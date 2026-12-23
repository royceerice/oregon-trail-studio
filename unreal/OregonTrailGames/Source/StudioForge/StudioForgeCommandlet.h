#pragma once

#include "CoreMinimal.h"
#include "Commandlets/Commandlet.h"
#include "StudioForgeCommandlet.generated.h"

// Builds Blueprints from a text file, without the editor's windows:
//   UE4Editor-Cmd.exe OregonTrailGames.uproject -run=StudioForge -spec=C:/.../proof.json
// The format is described in unreal/README.md.
UCLASS()
class UStudioForgeCommandlet : public UCommandlet
{
	GENERATED_BODY()

public:
	virtual int32 Main(const FString& Params) override;
};
