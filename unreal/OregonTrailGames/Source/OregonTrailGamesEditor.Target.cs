using UnrealBuildTool;

public class OregonTrailGamesEditorTarget : TargetRules
{
	public OregonTrailGamesEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V2;
		ExtraModuleNames.Add("StudioForge");
	}
}
