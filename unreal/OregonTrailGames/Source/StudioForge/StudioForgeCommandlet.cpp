#include "StudioForgeCommandlet.h"

#include "AssetRegistryModule.h"
#include "Blueprint/UserWidget.h"
#include "Blueprint/WidgetTree.h"
#include "Components/PanelWidget.h"
#include "Components/PanelSlot.h"
#include "Dom/JsonObject.h"
#include "EdGraphSchema_K2.h"
#include "Engine/Blueprint.h"
#include "Engine/BlueprintGeneratedClass.h"
#include "Engine/Texture2D.h"
#include "IImageWrapper.h"
#include "IImageWrapperModule.h"
#include "K2Node_CallFunction.h"
#include "K2Node_ComponentBoundEvent.h"
#include "K2Node_CustomEvent.h"
#include "K2Node_DynamicCast.h"
#include "K2Node_Event.h"
#include "K2Node_FunctionEntry.h"
#include "K2Node_FunctionResult.h"
#include "K2Node_IfThenElse.h"
#include "K2Node_Self.h"
#include "K2Node_VariableGet.h"
#include "K2Node_VariableSet.h"
#include "Kismet2/BlueprintEditorUtils.h"
#include "Kismet2/CompilerResultsLog.h"
#include "Kismet2/KismetEditorUtilities.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "Modules/ModuleManager.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "WidgetBlueprint.h"
#include "Blueprint/WidgetBlueprintGeneratedClass.h"

IMPLEMENT_MODULE(FDefaultModuleImpl, StudioForge);

DEFINE_LOG_CATEGORY_STATIC(LogStudioForge, Log, All);

typedef TSharedPtr<FJsonObject> FObj;
typedef TArray<TSharedPtr<FJsonValue>> FList;

static int32 GProblems = 0;

static void Problem(const FString& Text)
{
	GProblems++;
	UE_LOG(LogStudioForge, Error, TEXT("StudioForge: %s"), *Text);
}

static FString Str(const FObj& O, const TCHAR* Key, const FString& Default = FString())
{
	FString V;
	return O->TryGetStringField(Key, V) ? V : Default;
}

static const FList& List(const FObj& O, const TCHAR* Key)
{
	static const FList Empty;
	const FList* L = nullptr;
	return O->TryGetArrayField(Key, L) ? *L : Empty;
}

static UClass* FindClassNamed(const FString& Path)
{
	UClass* C = LoadObject<UClass>(nullptr, *Path);
	if (!C) Problem(FString::Printf(TEXT("no class %s"), *Path));
	return C;
}

// Every value in "set" is written the way Unreal itself writes properties as text.
static void SetProperties(UObject* Target, const FObj& Values)
{
	if (!Target || !Values.IsValid()) return;
	for (const auto& Pair : Values->Values)
	{
		FProperty* P = Target->GetClass()->FindPropertyByName(*Pair.Key);
		if (!P) { Problem(FString::Printf(TEXT("%s has no property %s"), *Target->GetClass()->GetName(), *Pair.Key)); continue; }
		const FString Text = Pair.Value->AsString();
		// Words for the player are taken as they are: Unreal's own form would show its quotation marks.
		if (FTextProperty* Words = CastField<FTextProperty>(P)) { Words->SetPropertyValue_InContainer(Target, FText::FromString(Text)); continue; }
		if (!P->ImportText(*Text, P->ContainerPtrToValuePtr<void>(Target), PPF_None, Target))
			Problem(FString::Printf(TEXT("%s.%s does not take %s"), *Target->GetName(), *Pair.Key, *Text));
	}
}

static FObj Sub(const FObj& O, const TCHAR* Key)
{
	const FObj* S = nullptr;
	return O->TryGetObjectField(Key, S) ? *S : FObj();
}

static UWidget* MakeWidget(UWidgetTree* Tree, const FObj& O)
{
	UClass* C = FindClassNamed(Str(O, TEXT("class")));
	if (!C) return nullptr;
	UWidget* W = Tree->ConstructWidget<UWidget>(C, *Str(O, TEXT("name")));
	W->bIsVariable = true;
	SetProperties(W, Sub(O, TEXT("set")));
	for (const auto& V : List(O, TEXT("children")))
	{
		const FObj Child = V->AsObject();
		UWidget* K = MakeWidget(Tree, Child);
		UPanelWidget* Panel = Cast<UPanelWidget>(W);
		if (!K) continue;
		if (!Panel) { Problem(W->GetName() + TEXT(" cannot hold other widgets")); continue; }
		UPanelSlot* PanelSlot = Panel->AddChild(K);
		if (!PanelSlot) { Problem(W->GetName() + TEXT(" is full")); continue; }
		SetProperties(PanelSlot, Sub(Child, TEXT("slot")));
	}
	return W;
}

static bool PinType(const FObj& V, FEdGraphPinType& T)
{
	const FString Kind = Str(V, TEXT("type"), TEXT("object"));
	if (Kind == TEXT("bool")) T.PinCategory = UEdGraphSchema_K2::PC_Boolean;
	else if (Kind == TEXT("int")) T.PinCategory = UEdGraphSchema_K2::PC_Int;
	else if (Kind == TEXT("float")) T.PinCategory = UEdGraphSchema_K2::PC_Float;
	else if (Kind == TEXT("name")) T.PinCategory = UEdGraphSchema_K2::PC_Name;
	else if (Kind == TEXT("string")) T.PinCategory = UEdGraphSchema_K2::PC_String;
	else if (Kind == TEXT("text")) T.PinCategory = UEdGraphSchema_K2::PC_Text;
	else if (Kind == TEXT("object"))
	{
		T.PinCategory = UEdGraphSchema_K2::PC_Object;
		T.PinSubCategoryObject = FindClassNamed(Str(V, TEXT("class")));
		return T.PinSubCategoryObject.IsValid();
	}
	else { Problem(TEXT("unknown type ") + Kind); return false; }
	return true;
}

template <class T> static T* Place(UEdGraph* Graph, TFunctionRef<void(T*)> Setup)
{
	T* N = NewObject<T>(Graph);
	Graph->AddNode(N, false, false);
	N->CreateNewGuid();
	Setup(N);
	N->PostPlacedNewNode();
	N->AllocateDefaultPins();
	return N;
}

static UEdGraphNode* MakeNode(UBlueprint* BP, UEdGraph* Graph, const FObj& O)
{
	const FString Kind = Str(O, TEXT("kind"));
	if (Kind == TEXT("entry"))
	{
		TArray<UK2Node_FunctionEntry*> Entries;
		Graph->GetNodesOfClass(Entries);
		return Entries.Num() ? Entries[0] : nullptr;
	}
	if (Kind == TEXT("result"))
	{
		TArray<UK2Node_FunctionResult*> Results;
		Graph->GetNodesOfClass(Results);
		return Results.Num() ? Results[0] : nullptr;
	}
	if (Kind == TEXT("custom")) return Place<UK2Node_CustomEvent>(Graph, [&](UK2Node_CustomEvent* N) { N->CustomFunctionName = *Str(O, TEXT("name")); });
	if (Kind == TEXT("self")) return Place<UK2Node_Self>(Graph, [](UK2Node_Self*) {});
	if (Kind == TEXT("branch")) return Place<UK2Node_IfThenElse>(Graph, [](UK2Node_IfThenElse*) {});
	if (Kind == TEXT("widgetEvent"))
	{
		const FString Widget = Str(O, TEXT("widget")), Event = Str(O, TEXT("event"));
		FObjectProperty* P = FindFProperty<FObjectProperty>(BP->SkeletonGeneratedClass, *Widget);
		FMulticastDelegateProperty* D = P ? FindFProperty<FMulticastDelegateProperty>(P->PropertyClass, *Event) : nullptr;
		if (!D) { Problem(FString::Printf(TEXT("no event %s on widget %s"), *Event, *Widget)); return nullptr; }
		return Place<UK2Node_ComponentBoundEvent>(Graph, [&](UK2Node_ComponentBoundEvent* N) { N->InitializeComponentBoundEventParams(P, D); });
	}
	// The rest may name another class than the Blueprint's own.
	const FString ClassPath = Str(O, TEXT("class"));
	UClass* C = ClassPath.IsEmpty() ? *BP->SkeletonGeneratedClass : FindClassNamed(ClassPath);
	if (!C) return nullptr;
	if (Kind == TEXT("event"))
	{
		return Place<UK2Node_Event>(Graph, [&](UK2Node_Event* N) { N->EventReference.SetExternalMember(*Str(O, TEXT("name")), C); N->bOverrideFunction = true; });
	}
	if (Kind == TEXT("call"))
	{
		UFunction* F = C->FindFunctionByName(*Str(O, TEXT("function")));
		if (!F) { Problem(FString::Printf(TEXT("no function %s in %s"), *Str(O, TEXT("function")), *C->GetName())); return nullptr; }
		return Place<UK2Node_CallFunction>(Graph, [&](UK2Node_CallFunction* N) { N->SetFromFunction(F); });
	}
	if (Kind == TEXT("cast")) return Place<UK2Node_DynamicCast>(Graph, [&](UK2Node_DynamicCast* N) { N->TargetType = C; N->SetPurity(false); });
	if (Kind == TEXT("get") || Kind == TEXT("set"))
	{
		const FName Var = *Str(O, TEXT("variable"));
		if (!FindFProperty<FProperty>(C, Var)) { Problem(FString::Printf(TEXT("no variable %s in %s"), *Var.ToString(), *C->GetName())); return nullptr; }
		auto Refer = [&](UK2Node_Variable* N) { if (ClassPath.IsEmpty()) N->VariableReference.SetSelfMember(Var); else N->VariableReference.SetExternalMember(Var, C); };
		if (Kind == TEXT("get")) return Place<UK2Node_VariableGet>(Graph, [&](UK2Node_VariableGet* N) { Refer(N); });
		return Place<UK2Node_VariableSet>(Graph, [&](UK2Node_VariableSet* N) { Refer(N); });
	}
	Problem(TEXT("unknown node kind ") + Kind);
	return nullptr;
}

static UEdGraphPin* FindPin(const TMap<FString, UEdGraphNode*>& Nodes, const FString& Ref, EEdGraphPinDirection Direction)
{
	FString Id, Pin;
	if (!Ref.Split(TEXT("."), &Id, &Pin)) { Problem(TEXT("a link needs node.pin: ") + Ref); return nullptr; }
	UEdGraphNode* const* N = Nodes.Find(Id);
	if (!N || !*N) { Problem(TEXT("no node for ") + Ref); return nullptr; }
	if (Pin == TEXT("result")) if (UK2Node_DynamicCast* CastNode = Cast<UK2Node_DynamicCast>(*N)) return CastNode->GetCastResultPin();
	if (UEdGraphPin* P = (*N)->FindPin(*Pin, Direction)) return P;
	FString Known;
	for (UEdGraphPin* P : (*N)->Pins) if (P->Direction == Direction) Known += TEXT(" ") + P->PinName.ToString();
	Problem(FString::Printf(TEXT("no pin %s, there are:%s"), *Ref, *Known));
	return nullptr;
}

static void MakeGraph(UBlueprint* BP, const FObj& O)
{
	const UEdGraphSchema_K2* Schema = GetDefault<UEdGraphSchema_K2>();
	const FString Name = Str(O, TEXT("name"));
	UEdGraph* Graph = nullptr;
	if (Name == TEXT("EventGraph"))
	{
		Graph = FBlueprintEditorUtils::FindEventGraph(BP);
		if (!Graph)
		{
			Graph = FBlueprintEditorUtils::CreateNewGraph(BP, UEdGraphSchema_K2::GN_EventGraph, UEdGraph::StaticClass(), UEdGraphSchema_K2::StaticClass());
			FBlueprintEditorUtils::AddUbergraphPage(BP, Graph);
		}
		// The greyed-out events the editor puts into every new graph would be there twice.
		for (UEdGraphNode* Ghost : TArray<UEdGraphNode*>(Graph->Nodes)) if (Ghost->IsAutomaticallyPlacedGhostNode()) Graph->RemoveNode(Ghost);
	}
	else
	{
		for (UEdGraph* G : BP->FunctionGraphs) if (G->GetFName() == *Name) Graph = G;
		if (!Graph) { Problem(TEXT("no function ") + Name); return; }
	}
	TMap<FString, UEdGraphNode*> Nodes;
	int32 X = 0;
	for (const auto& V : List(O, TEXT("nodes")))
	{
		const FObj N = V->AsObject();
		UEdGraphNode* Node = MakeNode(BP, Graph, N);
		if (!Node) { Problem(TEXT("node not made: ") + Str(N, TEXT("id"))); continue; }
		Node->NodePosX = X; X += 320;
		Nodes.Add(Str(N, TEXT("id")), Node);
	}
	// Links first, so that pins of "any" type know what they are before they get a value.
	for (const auto& V : List(O, TEXT("links")))
	{
		const FList& L = V->AsArray();
		UEdGraphPin* A = FindPin(Nodes, L[0]->AsString(), EGPD_Output);
		UEdGraphPin* B = FindPin(Nodes, L[1]->AsString(), EGPD_Input);
		if (A && B && !Schema->TryCreateConnection(A, B))
			Problem(FString::Printf(TEXT("cannot link %s to %s: %s"), *L[0]->AsString(), *L[1]->AsString(), *Schema->CanCreateConnection(A, B).Message.ToString()));
	}
	for (const auto& V : List(O, TEXT("nodes")))
	{
		const FObj N = V->AsObject(), Values = Sub(N, TEXT("pins"));
		if (!Values.IsValid()) continue;
		for (const auto& Pair : Values->Values)
		{
			UEdGraphPin* P = FindPin(Nodes, Str(N, TEXT("id")) + TEXT(".") + Pair.Key, EGPD_Input);
			if (!P) continue;
			const FString Text = Pair.Value->AsString();
			const FName Category = P->PinType.PinCategory;
			if (Category == UEdGraphSchema_K2::PC_Object || Category == UEdGraphSchema_K2::PC_Class)
			{
				UObject* Value = LoadObject<UObject>(nullptr, *Text);
				if (!Value) { Problem(TEXT("nothing at ") + Text); continue; }
				Schema->TrySetDefaultObject(*P, Value);
			}
			else if (Category == UEdGraphSchema_K2::PC_Text) Schema->TrySetDefaultText(*P, FText::FromString(Text));
			else Schema->TrySetDefaultValue(*P, Text);
		}
	}
}

static void MakeBlueprint(const FObj& O)
{
	const FString Path = Str(O, TEXT("path")), Name = FPackageName::GetShortName(Path);
	UClass* Parent = FindClassNamed(Str(O, TEXT("parent")));
	if (!Parent) return;
	const bool bWidget = Parent->IsChildOf(UUserWidget::StaticClass());
	UPackage* Package = CreatePackage(*Path);
	UBlueprint* BP = FKismetEditorUtilities::CreateBlueprint(Parent, Package, *Name, BPTYPE_Normal,
		bWidget ? UWidgetBlueprint::StaticClass() : UBlueprint::StaticClass(),
		bWidget ? UWidgetBlueprintGeneratedClass::StaticClass() : UBlueprintGeneratedClass::StaticClass());
	if (!BP) { Problem(TEXT("could not make ") + Path); return; }

	if (UWidgetBlueprint* WBP = Cast<UWidgetBlueprint>(BP))
	{
		const FObj Root = Sub(O, TEXT("root"));
		if (Root.IsValid()) WBP->WidgetTree->RootWidget = MakeWidget(WBP->WidgetTree, Root);
	}
	for (const auto& V : List(O, TEXT("variables")))
	{
		FEdGraphPinType T;
		const FObj Var = V->AsObject();
		if (PinType(Var, T) && !FBlueprintEditorUtils::AddMemberVariable(BP, *Str(Var, TEXT("name")), T, Str(Var, TEXT("value"))))
			Problem(TEXT("could not add variable ") + Str(Var, TEXT("name")));
	}
	for (const auto& V : List(O, TEXT("functions")))
	{
		const FName FunctionName = *V->AsString();
		UEdGraph* G = FBlueprintEditorUtils::CreateNewGraph(BP, FunctionName, UEdGraph::StaticClass(), UEdGraphSchema_K2::StaticClass());
		// A name the parent has too replaces the parent's function, with its inputs and its answer.
		UFunction* Inherited = Parent->FindFunctionByName(FunctionName);
		if (Inherited) FBlueprintEditorUtils::AddFunctionGraph<UClass>(BP, G, false, Inherited->GetOwnerClass());
		else FBlueprintEditorUtils::AddFunctionGraph<UClass>(BP, G, true, nullptr);
	}
	FBlueprintEditorUtils::MarkBlueprintAsStructurallyModified(BP);
	for (const auto& V : List(O, TEXT("graphs"))) MakeGraph(BP, V->AsObject());

	FCompilerResultsLog Results;
	FKismetEditorUtilities::CompileBlueprint(BP, EBlueprintCompileOptions::SkipGarbageCollection, &Results);
	for (const TSharedRef<FTokenizedMessage>& M : Results.Messages)
		if (M->GetSeverity() <= EMessageSeverity::Error) Problem(Path + TEXT(": ") + M->ToText().ToString());
	if (BP->Status == BS_Error) Problem(Path + TEXT(" does not compile"));
	if (BP->GeneratedClass) SetProperties(BP->GeneratedClass->GetDefaultObject(), Sub(O, TEXT("defaults")));

	FAssetRegistryModule::AssetCreated(BP);
	const FString File = FPackageName::LongPackageNameToFilename(Path, FPackageName::GetAssetPackageExtension());
	if (!UPackage::SavePackage(Package, BP, RF_Public | RF_Standalone, *File)) Problem(TEXT("could not save ") + File);
	else UE_LOG(LogStudioForge, Display, TEXT("StudioForge: made %s"), *Path);
}

// A picture for a page: a PNG file, kept as it is (sharp pixels, no compression).
static void MakeTexture(const FObj& O)
{
	const FString Path = Str(O, TEXT("path")), From = Str(O, TEXT("file"));
	TArray<uint8> Raw, Pixels;
	IImageWrapperModule& Images = FModuleManager::LoadModuleChecked<IImageWrapperModule>(TEXT("ImageWrapper"));
	TSharedPtr<IImageWrapper> Png = Images.CreateImageWrapper(EImageFormat::PNG);
	if (!FFileHelper::LoadFileToArray(Raw, *From) || !Png->SetCompressed(Raw.GetData(), Raw.Num()) || !Png->GetRaw(ERGBFormat::BGRA, 8, Pixels)) { Problem(TEXT("not a PNG picture: ") + From); return; }
	UPackage* Package = CreatePackage(*Path);
	UTexture2D* T = NewObject<UTexture2D>(Package, *FPackageName::GetShortName(Path), RF_Public | RF_Standalone);
	T->Source.Init(Png->GetWidth(), Png->GetHeight(), 1, 1, TSF_BGRA8, Pixels.GetData());
	T->CompressionSettings = TC_EditorIcon;
	T->MipGenSettings = TMGS_NoMipmaps;
	T->LODGroup = TEXTUREGROUP_UI;
	T->Filter = TF_Nearest;
	T->SRGB = true;
	T->NeverStream = true;
	T->UpdateResource();
	FAssetRegistryModule::AssetCreated(T);
	const FString File = FPackageName::LongPackageNameToFilename(Path, FPackageName::GetAssetPackageExtension());
	if (!UPackage::SavePackage(Package, T, RF_Public | RF_Standalone, *File)) Problem(TEXT("could not save ") + File);
	else UE_LOG(LogStudioForge, Display, TEXT("StudioForge: made %s"), *Path);
}

int32 UStudioForgeCommandlet::Main(const FString& Params)
{
	FString File, Text;
	FObj Root;
	if (!FParse::Value(*Params, TEXT("spec="), File) || !FFileHelper::LoadFileToString(Text, *File)) { Problem(TEXT("give a file: -spec=...")); return 1; }
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid()) { Problem(File + TEXT(" is not valid JSON")); return 1; }
	for (const auto& V : List(Root, TEXT("textures"))) MakeTexture(V->AsObject());
	for (const auto& V : List(Root, TEXT("blueprints"))) MakeBlueprint(V->AsObject());
	UE_LOG(LogStudioForge, Display, TEXT("StudioForge: finished with %d problems"), GProblems);
	return GProblems ? 1 : 0;
}
