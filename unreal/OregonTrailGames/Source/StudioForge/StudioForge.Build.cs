using UnrealBuildTool;

public class StudioForge : ModuleRules
{
	public StudioForge(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PrivateDependencyModuleNames.AddRange(new string[] {
			"Core", "CoreUObject", "Engine", "UnrealEd", "BlueprintGraph", "KismetCompiler", "Kismet",
			"UMG", "UMGEditor", "Slate", "SlateCore", "Json", "AssetRegistry", "ImageWrapper"
		});
	}
}
