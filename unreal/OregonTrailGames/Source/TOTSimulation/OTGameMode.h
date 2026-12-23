#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "OTGameMode.generated.h"

// An empty stand-in with the names of the game's own class (/Script/TOTSimulation.OTGameMode), so that our Blueprints
// compile. In the game the real class answers. Nothing of this module goes into a pack.
UCLASS()
class TOTSIMULATION_API AOTGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Story") void SetMenuOption(int32 Option) {}
	UFUNCTION(BlueprintCallable, Category = "Story") void SetEventContinue() {}
};
