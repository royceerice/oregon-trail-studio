-- Headless campaign probe for the isolated lab (copied into Mods/Probe/Scripts/main.lua by
-- work/test-campaign.ps1). Writes work/native-lab/campaign-report.txt.
-- Phases (campaign-report.txt.phase):
--   menu    list the journeys the game offers (GetDBScenarios + journey menu panels), then stop
--   play    open the campaign from the journey menu, press START JOURNEY, follow it into travel
--   travel  launch the campaign through OTGameInstance.SetLaunchScenario, play leg 1 across the
--           leg transition into leg 2, save at the first leg-2 town (campaign-report.txt.save)
--   reload  launch the campaign again with that save, check the restored state, finish the journey
--   stock   launch nothing (default journey) and check the stock Oregon Trail start is unchanged
--   story   launch the campaign with morning events on and travel to the finish, logging each of the
--           campaign's story scenes (expect story=) as it shows, and picking its first choice.
--           With expect storystock=1 (classic journeys, work/journey-server-test.mjs --keep) it plays
--           the default Oregon Trail instead, and stops two days after the last expected scene or on
--           day storydays=
--           rounds=N  rounds the probe plays in a minigame for money before it walks away (5)
--           picks=Title:2;...  takes another choice than the first on those scenes. Pages, choices and
--           every save the game makes go to campaign-report.txt.saves in order (choices-verify.mjs).
-- The expected campaign facts come from campaign-report.txt.expect (written by the runner).
local base="C:/Users/royce/Documents/Codex/oregon-trail-modder/work/native-lab/campaign-report.txt"
local function log(s) local f=assert(io.open(base,"a"));f:write(s,"\n");f:close() end
local function readFile(p) local f=io.open(p,"rb");if not f then return nil end;local d=f:read("*a");f:close();return d end
local mode=(readFile(base..".phase") or ""):match("^(%w+)")
if mode~="menu" and mode~="play" and mode~="travel" and mode~="reload" and mode~="stock" and mode~="story" then return end
log("boot "..mode)
local h=require("UEHelpers")
local expect={}
for k,v in (readFile(base..".expect") or ""):gmatch("([%w_]+)=([^\r\n]*)") do expect[k]=v end
local GS=StaticFindObject("/Script/Engine.Default__GameplayStatics")
local render=os.getenv("STUDIO_CAMPAIGN_RENDER")=="1"
local db=nil
local n,launched,saved,done=0,false,nil,false
local lastState,lastLoc=-1,""
local lastMode=""
local menuAt=nil
local visited={}

local function fail(msg) log("FAIL "..msg);log("end");done=true end
local function str(x) local ok,s=pcall(function() return x:ToString() end);return ok and s or tostring(x) end
local function params(path)
 local fn=StaticFindObject(path)
 if not fn or not fn:IsValid() then log("no function "..path);return end
 local list={}
 pcall(function() fn:ForEachProperty(function(p) table.insert(list,p:GetFName():ToString()..":"..p:GetClass():GetFName():ToString()) end) end)
 log("params "..(path:match(":(.+)$") or path:match("([^.]+)$")).." "..table.concat(list,","))
end
local function gameInstance(gm)
 local gi=FindFirstOf("BP_GameInstance_C")
 if gi and gi:IsValid() then return gi end
 return GS:GetGameInstance(gm)
end

-- Find the campaign's FScenario by its fingerprint (start date + oxen), the IDs are opaque in Lua.
local function findScenario(gi,gm)
 local list={}
 gi:GetDBScenarios(list)
 local found,count,hits=nil,0,0
 -- expect nthmatch=N: several original journeys share a start date; take the Nth of them, not the last.
 local nth=tonumber(expect.nthmatch or "")
 for _,o in ipairs(list) do
  count=count+1
  local id=type(o)=="userdata" and o.get and o:get() or o
  local row=db:GetScenario(id,gm)
  if row.StartYear==tonumber(expect.year) and row.StartDay==tonumber(expect.day) and row.OxenCount==tonumber(expect.oxen) and row.XPMultiplier>0 then hits=hits+1;if not nth or hits==nth then found=id end end
 end
 return found,count
end

-- Native IDs do not survive Lua, so the current town and leg are read from the latest GameSave.
local townNames={}
for k,v in (expect.towns or ""):gmatch("([%w]+):([^;]+)") do townNames[k]=v end
local current={loc="?",leg="?"}
local legKeys={}
for k in (expect.legs or ""):gmatch("[^,]+") do table.insert(legKeys,k) end
local function parseSave(str)
 local run=str:match('"TrailRun"(.*)') or str
 current.loc=run:match('"Location": "([^"]+)"') or current.loc
 -- Leg n is active once n-1 legs are listed in CompletedLegs (the save names no leg ID directly).
 local completed=run:match('"CompletedLegs": (%b[])')
 if completed then local k=0;for _ in completed:gmatch('"Days"') do k=k+1 end;current.leg=legKeys[k+1] or ("leg"..(k+1))
 elseif run:find('"Location"',1,true) then current.leg=legKeys[1] or "leg1" end
 current.year=run:match('"StartTime": %[%s*(%d+)') or current.year
end
local function locName(gm) return townNames[current.loc] or current.loc end
local function legName(gm) return current.leg end
local function endLeg(gm)
 local ok,r=pcall(function() local o={};local v=gm:IsCurrentLocationEndOfLeg(o);return tostring(v) end)
 return ok and r or "?"
end
-- Story phase: what happened, in order, one line each: "page ..." and "save {json}".
local function trace(s) local f=io.open(base..".saves","ab");if f then f:write((s:gsub("[\r\n]+"," ")),"\n");f:close() end end
if mode=="story" then local f=io.open(base..".saves","wb");if f then f:close() end end
local function hookSave(gm)
 local fn=gm:GetClass():GetFullName():match("^[^ ]+ (.+)$")..":GameSave"
 RegisterHook(fn,function(self,data) saved=data:get():ToString();parseSave(saved);if saved:find('"TrailRun":%s*{%s*}') then current.complete=true end;log("save "..#saved.." at "..current.loc.." leg "..current.leg)
  local f=io.open(base..".lastsave","wb");if f then f:write(saved);f:close() end
  if mode=="story" then trace("save "..saved) end
  if items and items.todo and #items.todo==0 and not items.busy and not items.kept and not expect.itemreload then
   items.kept=true;f=io.open(base..".items-save","wb");if f then f:write(saved);f:close() end;log("kept this save for the reload")
  end end)
end

-- Names of the textures/sprites shown by Image widgets inside a user widget.
-- Every Image brush resource inside a user widget, as class:name (materials included).
function brushes(widget)
 local key="."..widget:GetFName():ToString()..".WidgetTree."
 local out={}
 for _,im in ipairs(FindAllOf("Image") or {}) do
  if im:IsValid() and im:GetFullName():find(key,1,true) then
   pcall(function() local r=im.Brush.ResourceObject;if r and r:IsValid() then
    local d=r:GetClass():GetFName():ToString()..":"..r:GetFName():ToString()
    pcall(function() if r:GetClass():GetFName():ToString():find("Material") then
     for _,tp in ipairs(r.TextureParameterValues or {}) do pcall(function() d=d.."["..tp.ParameterInfo.Name:ToString().."="..tp.ParameterValue:GetFName():ToString().."]" end) end
    end end)
    table.insert(out,im:GetFName():ToString().."="..d) end end)
  end
 end
 table.sort(out)
 return out
end
function images(widget)
 local key="."..widget:GetFName():ToString()..".WidgetTree."
 local out={}
 for _,im in ipairs(FindAllOf("Image") or {}) do
  if im:IsValid() and im:GetFullName():find(key,1,true) then
   pcall(function() local r=im.Brush.ResourceObject;if r and r:IsValid() then local nm=r:GetFName():ToString();if nm:find("^S_Main_") or nm:find("^S_StudioCard_") or nm:find("ButtonIcon") then table.insert(out,nm) end end end)
  end
 end
 table.sort(out)
 local uniq={};for i,v in ipairs(out) do if v~=out[i-1] then table.insert(uniq,v) end end
 return uniq
end
function isMine(id,gm)
 local ok,row=pcall(function() return db:GetScenario(id,gm) end)
 return ok and row.StartYear==tonumber(expect.year) and row.StartDay==tonumber(expect.day) and row.OxenCount==tonumber(expect.oxen)
end
local function menuProbe(gm,gi)
 params("/Script/TOTSimulation.OTGameInstance:GetDBScenarios")
 params("/Script/TOTSimulation.OTGameInstance:SetLaunchScenario")
 params("/Script/TOTSimulation.OTGameInstance:GetScenarioDisplayDetails")
 local scn,count=findScenario(gi,gm)
 log("db scenarios "..count.." campaign "..tostring(scn~=nil))
 if scn then
  local row=db:GetScenario(scn,gm)
  log("campaign row year="..row.StartYear.." month="..str(row.StartMonth).." unlocked="..tostring(row.IsUnlocked).." pace="..str(row.Pace))
  local ok,v=pcall(function() local t=db:GetScenarioType(row.Type,gm);return "hidden="..tostring(t.IsHidden).." order="..t.UIOrder end)
  log("campaign type "..tostring(v))
 end
 params("/Script/TOTSimulation.OTLoadSave:GetGameSaveDetails")
 params("/Script/TOTSimulation.GameSaveDetails")
 params("/Script/TOTSimulation.ProfileScenario")
 params("/Game/GameloftSave/BPFL_GameloftSave.BPFL_GameloftSave_C:GetCurrentSaveGameDetails")
 local ok,e=pcall(function()
  local lib=StaticFindObject("/Game/GameloftSave/BPFL_GameloftSave.Default__BPFL_GameloftSave_C")
  log("gameloft lib "..tostring(lib and lib:IsValid()))
  local out={}
  local r=lib:GetCurrentSaveGameDetails(gm,out)
  log("details call ok "..type(r).." "..type(out))
  local d=out.GameSaveDetails or r
  local count,mine=0,0
  if d and d.Scenarios then
   d.Scenarios:ForEach(function(i,el) count=count+1 local p=el:get();local row=db:GetScenario(p.ScenarioID,gm);if row.StartYear==tonumber(expect.year) and row.StartDay==tonumber(expect.day) then mine=i;log("profile scenario mine index "..i.." unlocked="..tostring(p.bIsUnlocked)) end end)
  end
  log("profile scenarios "..count.." mine="..mine)
 end)
 if not ok then log("details error "..tostring(e)) end
 -- Open the journey list the way the main menu's Journeys button does.
 local classes={}
 for _,w in ipairs(FindAllOf("UserWidget") or {}) do local c=w:GetClass():GetFName():ToString();if c:find("Menu",1,true) and not classes[c] then classes[c]=true end end
 local list={};for c in pairs(classes) do table.insert(list,c) end;table.sort(list)
 log("menu widgets "..table.concat(list,","))
 local mm=FindFirstOf("WBP_Main_Game_Menu_C")
 log("main menu "..tostring(mm and mm:IsValid()))
 for _,f in ipairs({"ChangeSelectionType","PopulateScenarioPanel","SelectScenario","ScenarioIDToTypeID","OnJourneySelected"}) do params("/Game/UI/Main/WBP_Scenario_Type_Menu.WBP_Scenario_Type_Menu_C:"..f) end
 params("/Game/UI/Main/Scenario/WBP_Base_Scenario_Panel.WBP_Base_Scenario_Panel_C:SetScenarioData")
 params("/Game/UI/Main/Scenario/WBP_Scenario_Panel_List.WBP_Scenario_Panel_List_C:AddPanel")
 params("/Game/UI/Base/BPFL_UI_Menu_Functions.BPFL_UI_Menu_Functions_C:GetMenuController")
 ui.added={}
 RegisterHook("/Game/UI/Main/Scenario/WBP_Scenario_Panel_List.WBP_Scenario_Panel_List_C:AddPanel",function(self,ps,idx)
  local p=ps:get()
  local row=nil
  pcall(function() row=db:GetScenario(p.ScenarioID,gm) end)
  local tag=row and (tostring(row.StartYear).."/"..tostring(row.StartDay).."/"..tostring(row.OxenCount)) or "?"
  table.insert(ui.added,tag..(p.bIsUnlocked and "" or "L"))
  if row and isMine(p.ScenarioID,gm) then log("campaign panel added unlocked="..tostring(p.bIsUnlocked).." completed="..tostring(p.bIsCompleted)) end
 end)
end

-- Party creation after START JOURNEY, for campaigns without a fixed party: the real menus' bound
-- click events, like a player. WBP_PartySelection_Menu shows four groups of travellers; a click on a
-- traveller (WBP_PartySelection_Character SelectionButton) picks them for that group. Then the
-- rename screen's ConfirmActionButton, and the contracts intro's NextButton where a journey has one.
local function visibleOf(cls)
 local out={}
 for _,w in ipairs(FindAllOf(cls) or {}) do if w:IsValid() and w:IsVisible() then table.insert(out,w) end end
 return out
end
-- "Name/Class" of party member i (the class field's name differs between structs; try the usual ones).
function partyMember(gm,i)
 local name,class="?","?"
 local d=nil;pcall(function() d=gm:GetCharacterData(i) end)
 if not d then return "?/?" end
 local function str(x)
  if type(x)=="table" then for _,k in ipairs({"RowName","Name","Value"}) do local ok,v=pcall(function() return x[k]:ToString() end);if ok and v and v~="" then return v end end return nil end
  local ok,v=pcall(function() return x:ToString() end);if ok and v~="" then return v end
  return nil
 end
 for _,f in ipairs({"Name","NameID","CharacterName_ID","FirstName"}) do local ok,v=pcall(function() return str(d[f]) end);if ok and v then name=v;break end end
 for _,f in ipairs({"Class","CharacterClass","ClassID","CharacterClass_ID"}) do local ok,v=pcall(function() return str(d[f]) end);if ok and v then class=v;break end end
 return name.."/"..class
end
function partyDrive(gm)
 local sel=visibleOf("WBP_PartySelection_Menu_C")[1]
 if sel then
  ui.party=ui.party or {picked={},clicks=0,seen=0}
  local P=ui.party
  local chars=visibleOf("WBP_PartySelection_Character_C")
  if P.seen==0 then
   local groups={}
   for _,c in ipairs(chars) do local g=c:GetFullName():match("%.(Group%d)%.") or "?";groups[g]=(groups[g] or 0)+1 end
   local l={};for g,k in pairs(groups) do table.insert(l,g.."="..k) end;table.sort(l)
   log("party selection open: "..#chars.." travellers "..table.concat(l," "))
  end
  P.seen=P.seen+1
  local count=-1;pcall(function() count=sel.CharacterSelectedArray:GetArrayNum() end)
  for _,pop in ipairs(visibleOf("WBP_PartySelection_Info_Popup_C")) do pcall(function() pop:GoBack() end) end
  -- The next group without a pick: click its first traveller.
  for _,c in ipairs(chars) do
   local g=c:GetFullName():match("%.(Group%d)%.") or c:GetFName():ToString()
   if not P.picked[g] then
    P.picked[g]=true;P.clicks=P.clicks+1
    local name="?";pcall(function() name=c.CharacterName_ID:ToString() end)
    local ok,e=pcall(function() c:BndEvt__WBP_PartySelection_Character_SelectionButton_K2Node_ComponentBoundEvent_3_OnClicked__DelegateSignature(c.SelectionButton) end)
    log("party pick "..g.." "..name.." "..tostring(ok)..(ok and "" or " "..tostring(e)).." selected before "..count)
    return
   end
  end
  log("party picks done "..P.clicks.." selected "..count)
  return
 end
 local ren=visibleOf("WBP_PartyRename_Menu_C")[1]
 if ren then
  local names={}
  for i=0,gm:GetCharacterCount()-1 do table.insert(names,partyMember(gm,i)) end
  log("party rename screen: "..table.concat(names,","))
  local ok,e=pcall(function() ren:BndEvt__ConfirmActionButton_K2Node_ComponentBoundEvent_5_OnClicked__DelegateSignature(ren.ContinueButton) end)
  log("party confirmed "..tostring(ok)..(ok and "" or " "..tostring(e)))
  return
 end
 local con=visibleOf("WBP_ContractsIntro_Menu_C")[1]
 if con then
  local ok=pcall(function() con:BndEvt__WBP_ContractsIntro_Menu_NextButton_K2Node_ComponentBoundEvent_0_OnClicked__DelegateSignature(con.NextButton) end)
  log("contracts intro next "..tostring(ok))
 end
end

local function panelReport(tag)
 local panels=FindAllOf("WBP_Scenario_Default_Panel_C") or {}
 local out={}
 for _,p in ipairs(panels) do
  local title=""
  local key=p:GetFName():ToString()
  for _,tb in ipairs(FindAllOf("TextBlock") or {}) do
   local full=tb:GetFullName()
   if full:find("."..key..".WidgetTree.",1,true) and full:find("Title",1,true) then title=title..tb:GetText():ToString() end
  end
  local yr="?"
  pcall(function() yr=tostring(db:GetScenario(p.ScenarioID,p).StartYear) end)
  table.insert(out,title.."/"..yr.."/"..tostring(p:IsVisible()))
 end
 log("panels "..tag.." "..#panels.." "..table.concat(out," | "))
end

local function dumpPanels()
 local tm=FindFirstOf("WBP_Scenario_Type_Menu_C")
 log("type menu "..tostring(tm and tm:IsValid()))
 panelReport("initial")
 if tm and tm:IsValid() then
  for i=0,3 do
   local ok,e=pcall(function() tm:ChangeSelectionType(i) end)
   panelReport("type"..i.." "..tostring(ok))
  end
 end
 local titles={}
 for _,tb in ipairs(FindAllOf("TextBlock") or {}) do
  local full=tb:GetFullName()
  if full:find("Scenario",1,true) then local t=tb:GetText():ToString(); if t~="" and #titles<80 then table.insert(titles,t) end end
 end
 log("menu texts "..table.concat(titles," | "))
end

-- Drive the real front end: title -> main menu -> Journeys -> campaign card -> info -> Play.
ui={step="title",wait=0}
local function valid(o) return o and o:IsValid() end
local function texts(widget)
 local key="."..widget:GetFName():ToString()..".WidgetTree."
 local out={}
 for _,tb in ipairs(FindAllOf("TextBlock") or {}) do
  if tb:GetFullName():find(key,1,true) then local t=tb:GetText():ToString(); if t~="" then table.insert(out,(t:gsub("[\r\n]+"," "))) end end
 end
 return out
end
function menuDrive(gm)
 ui.wait=ui.wait-1
 if ui.wait>0 then return end
 if ui.step=="title" then
  local t=FindFirstOf("WBP_Title_Menu_C")
  local m=FindFirstOf("WBP_Main_Game_Menu_C")
  if valid(m) then ui.step="main";return end
  if valid(t) then
   ui.tries=(ui.tries or 0)+1
   if ui.tries==1 then for _,f in ipairs({"SkipAndContinue","LeaveMenu","OnProfileLoaded","CheckProfileExists","HardSkip","SoftSkip"}) do params("/Game/UI/Main/WBP_Title_Menu.WBP_Title_Menu_C:"..f) end
    params("/Game/UI/Base/BP_Menu_Controller.BP_Menu_Controller_C:AddMenu") end
   local steps={"OnProfileLoaded","SkipAndContinue","BndEvt__WBP_Title_Menu_Continue_K2Node_ComponentBoundEvent_2_OnClicked__DelegateSignature","HardSkip","LeaveMenu"}
   local f=steps[ui.tries]
   if f then local ok,e=pcall(function() t[f](t) end);log("title "..f.." "..tostring(ok).." "..tostring(e)) end
   ui.wait=10
  end
 elseif ui.step=="main" then
  local m=nil
  for _,x in ipairs(FindAllOf("WBP_Main_Game_Menu_C") or {}) do if x:IsValid() and x:IsVisible() then m=x end end
  if not m then return end
  if not ui.shown then ui.shown=true;ui.wait=20;log("main menu visible");return end
  ui.clicks=(ui.clicks or 0)+1
  log("main menu texts "..table.concat(texts(m)," | "):sub(1,300))
  ui.before={}
  for _,w in ipairs(FindAllOf("UserWidget") or {}) do if w:IsValid() and w:IsVisible() then ui.before[w:GetClass():GetFName():ToString()]=true end end
  local b=m.JourneyButton;if not valid(b) then b=m end
  m:BndEvt__JourneyButton_K2Node_ComponentBoundEvent_0_OnClicked__DelegateSignature(b)
  log("journeys clicked");ui.step="list";ui.wait=15
 elseif ui.step=="list" then
  local tm=FindFirstOf("WBP_Scenario_Type_Menu_C")
  if not valid(tm) then
   ui.miss=(ui.miss or 0)+1
   if ui.miss==30 then
    local ok,e=pcall(function()
     local lib=StaticFindObject("/Game/UI/Base/BPFL_UI_Menu_Functions.Default__BPFL_UI_Menu_Functions_C")
     local ctl=lib:GetMenuController(gm)
     log("menu controller "..tostring(ctl and ctl:IsValid()))
     local cls=StaticFindObject("/Game/UI/Main/WBP_Scenario_Type_Menu.WBP_Scenario_Type_Menu_C")
     local pc=FindFirstOf("PlayerController")
     local w=StaticFindObject("/Script/UMG.Default__WidgetBlueprintLibrary"):Create(gm,cls,pc)
     log("type menu created "..tostring(w and w:IsValid()))
     ctl:AddMenu(w,0,0)
     log("type menu added")
    end)
    if not ok then log("create error "..tostring(e)) end
    return
   end
   if ui.miss%40==1 then
    local seen={}
    for _,w in ipairs(FindAllOf("UserWidget") or {}) do if w:IsValid() and w:IsVisible() then local c=w:GetClass():GetFName():ToString();if not (ui.before or {})[c] then seen[c]=(seen[c] or 0)+1 end end end
    local l={};for c,k in pairs(seen) do table.insert(l,c.."x"..k) end;table.sort(l)
    log("widgets "..table.concat(l,","))
   end
   return
  end
  for cat=0,(ui.listShot and valid(ui.card)) and -1 or 3 do
   pcall(function() tm:ChangeSelectionType(cat) end)
   local titles,mine={},nil
   for _,p in ipairs(FindAllOf("WBP_Scenario_Default_Panel_C") or {}) do
    if p:IsValid() and p:GetParent():IsValid() then
     local ps=p.ProfileScenario
     local t=table.concat(texts(p),"/")
     if isMine(ps.ScenarioID,gm) then mine=p;t="*"..t;log("campaign card "..t.." unlocked="..tostring(ps.bIsUnlocked).." completed="..tostring(ps.bIsCompleted)) end
     table.insert(titles,t:sub(1,40))
    end
   end
   log("journey list "..cat.." "..#titles..": "..table.concat(titles," | "))
   log("panels added "..#ui.added..": "..table.concat(ui.added," "));ui.added={}
   if mine then ui.card=mine;ui.cat=cat;break end
  end
  if not ui.card then fail("campaign card not in the journey menu");return end
  if not ui.brushed then ui.brushed=true;log("card brushes "..table.concat(brushes(ui.card),",")) end
  if render and mode=="menu" and not ui.listShot then
   -- Test-only: bring the campaign card into view and frame the journey list.
   pcall(function() ui.card:SetKeyboardFocus() end)
   pcall(function() local sb=ui.card:GetParent();for i=1,6 do if sb and sb:IsValid() and sb:GetClass():GetFName():ToString()=="ScrollBox" then sb:ScrollWidgetIntoView(ui.card,true,1,0);break end;sb=sb:GetParent() end end)
   ui.listShot=1;ui.wait=40;return
  end
  if render and mode=="menu" and ui.listShot==1 then
   StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString("Shot ShowUI"),GS:GetPlayerController(gm,0))
   log("requested frame journey list");ui.listShot=2;ui.wait=20;return
  end
  local ok,e=pcall(function() tm:OnJourneySelected(ui.card.ProfileScenario,0) end)
  log("selected "..tostring(ok).." "..tostring(e));ui.step="info";ui.wait=10
 elseif ui.step=="info" then
  local im=FindFirstOf("WBP_Scenario_Info_Menu_C")
  if not valid(im) then return end
  log("info texts "..table.concat(texts(im)," | "):sub(1,900))
  log("info images "..table.concat(images(im),","))
  if ui.card and ui.card:IsValid() then log("card images "..table.concat(images(ui.card),",")) end
  if mode=="menu" and render and not ui.shot then
   -- Let the info screen's intro animation settle, then request a game-rendered frame.
   ui.shot=true;ui.wait=40;return
  elseif mode=="menu" and render and ui.shot==true then
   StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString("Shot ShowUI"),GS:GetPlayerController(gm,0))
   log("requested frame info screen");ui.shot="taken";ui.wait=20;return
  end
  if mode=="menu" then log("menu done");log("end");done=true;return end
  local b=im.PlayButton;if not valid(b) then b=im end
  im:BndEvt__PlayButton_3_K2Node_ComponentBoundEvent_0_OnClicked__DelegateSignature(b)
  log("play clicked");ui.step="launch";ui.wait=5
 end
end

-- The native leg map, built the way WBP_Map_Menu does (see work/map-sim.lua): which layout class the
-- current leg uses and the town names its pins show.
-- Town pin pictures a map layout draws, read from its own town nodes (map.Locations[i].DestinationImage):
-- sprite names (as T_ names) and the textures bound to the pin materials. No global object scan.
function pinTextures(map)
 local seen,out={},{}
 local function add(n) n=n:gsub("^S_","T_");if (n:find("Map_Location",1,true) or n:find("StudioMarker",1,true)) and not seen[n] then seen[n]=true;table.insert(out,n) end end
 pcall(function() map.Locations:ForEach(function(i,el) pcall(function()
  local im=el:get().DestinationImage
  if not (im and im:IsValid()) then return end
  local r=im.Brush.ResourceObject
  if not (r and r:IsValid()) then return end
  add(r:GetFName():ToString())
  pcall(function() r.TextureParameterValues:ForEach(function(j,tp) pcall(function() add(tp:get().ParameterValue:GetFName():ToString()) end) end) end)
 end) end) end)
 table.sort(out)
 return out
end
function mapReport(gm,tag)
 local result=nil
 local ok,e=pcall(function()
  local menu=FindFirstOf("WBP_Map_Menu_C")
  if not valid(menu) then
   pcall(function() LoadAsset("/Game/UI/Map/WBP_Map_Menu.WBP_Map_Menu") end)
   local cls=StaticFindObject("/Game/UI/Map/WBP_Map_Menu.WBP_Map_Menu_C")
   local pc=StaticFindObject("/Script/Engine.Default__GameplayStatics"):GetPlayerController(gm,0)
   menu=StaticFindObject("/Script/UMG.Default__WidgetBlueprintLibrary"):Create(gm,cls,pc)
  end
  if render and not menu:IsInViewport() then menu:AddToViewport(500) end
  menu:CreateMap()
  local map=menu.CurrentMap
  if render and tag:find("^depart") then
   -- Test-only: attach the native layout straight to the viewport for the capture (as map-sim.lua).
   map:RemoveFromParent();map:AddToViewport(9999);map:SetVisibility(0);map:SetRenderOpacity(1.0)
  end
  if #map.Locations==0 then map:CreateArrays() end
  map.Locations:ForEach(function(i,el) el:get().OptionButton:SetVisibility(1) end)
  map:SetData()
  map:SetCurrentLocation()
  -- Pin labels: each town node's own LocationName text (no global TextBlock scan, which can touch
  -- widgets of maps built at earlier stops while they are being garbage collected).
  local labels={}
  local mapPath=map:GetFullName():match("^%S+ (.+)$")
  map.Locations:ForEach(function(i,el)
   local label=""
   local ok,err=pcall(function()
    local path=mapPath..".WidgetTree."..el:get():GetFName():ToString()..".WidgetTree.LocationName"
    local tb=StaticFindObject(path)
    if tb and tb:IsValid() then label=tb.Text:ToString() elseif i==1 then log("label not found "..path) end
   end)
   if not ok and i==1 then log("label error "..tostring(err)) end
   table.insert(labels,label)
  end)
  local legTitle=""
  pcall(function() legTitle=menu.LegName:GetText():ToString() end)
  log("map "..tag.." layout "..map:GetClass():GetFName():ToString().." nodes "..#map.Locations.." labels "..table.concat(labels,"|").." title "..legTitle)
  log("map pins "..tag.." layout "..map:GetClass():GetFName():ToString().." "..table.concat(pinTextures(map),","))
  result=map
  current.mapLeg=map:GetClass():GetFName():ToString():gsub("^WBP_Studio",""):gsub("_C$","")
 end)
 if not ok then log("map "..tag.." error "..tostring(e)) end
 return result
end

-- Story phase: the morning event page. Visible text of the event widgets, and which of the
-- campaign's scene titles (expect story=title|towns;...) it shows.
-- Scene number -> title (expect story=title|number|towns;...). The compiled scenes set the morning
-- event's local StudioCampaignScene to their number (campaign-story.mjs): under -nullrhi the event text
-- widgets stay empty and GetEventMenuOptions reports 0, but SetMenuOption still chooses.
local storyTitles={}
for t,k in (expect.story or ""):gmatch("([^;|]+)|(%d+)|[^;]*") do storyTitles[tonumber(k)]=t end
local story={seen={},age=0,count=0,chosen={}}
local function eventText()
 local parts={}
 for _,cl in ipairs({"TextBlock","RichTextBlock"}) do
  for _,w in ipairs(FindAllOf(cl) or {}) do
   pcall(function()
    if w:IsValid() and w:IsVisible() and w:GetFullName():lower():find("event",1,true) then
     local txt=w:GetText():ToString()
     if #txt>0 then table.insert(parts,txt) end
    end
   end)
  end
 end
 return table.concat(parts," / ")
end
-- expect scenery=1: what the scenery blueprints hold when a page has been up for a moment (to compare
-- a campaign with the original trail).
function transitionState()
 local v="none";pcall(function() local t=FindFirstOf("BP_TransitionLoader_C");if t and t:IsValid() then v="?";v=tostring(t.State) end end);return v
end
function worldDrawn(gm)
 local v="?";pcall(function() v=tostring(GS:GetEnableWorldRendering(gm)) end);return v
end
-- expect stageinfo=1: where the camera and everybody on the stage are, for the preview in the Studio.
local function stageInfo(gm,what)
 pcall(function()
  local cm=GS:GetPlayerCameraManager(gm,0);local l,r=cm:GetCameraLocation(),cm:GetCameraRotation()
  log(string.format("stage camera %s | %.1f,%.1f,%.1f | %.2f,%.2f,%.2f | %.2f",what,l.X,l.Y,l.Z,r.Pitch,r.Yaw,r.Roll,cm:GetFOVAngle()))
 end)
 for _,o in ipairs(FindAllOf("Actor") or {}) do pcall(function()
  local c=o:GetClass():GetFName():ToString()
  if c:find("Character",1,true) or c:find("NPC",1,true) or c:find("GroupParty",1,true) or c:find("ItemWagon",1,true) or c:find("ItemOxen",1,true) then
   local l=o:K2_GetActorLocation();log(string.format("stage actor %s | %s | %.0f,%.0f,%.0f | hidden %s",what,c,l.X,l.Y,l.Z,tostring(o.bHidden)))
  end end) end
end

local function sceneryDump(gm)
 log("scene world drawn "..worldDrawn(gm))
 pcall(function()
  local cm=GS:GetPlayerCameraManager(gm,0)
  local l=cm:GetCameraLocation()
  log(string.format("scene camera at %.0f,%.0f,%.0f fov %.1f class %s",l.X,l.Y,l.Z,cm:GetFOVAngle(),cm:GetClass():GetFName():ToString()))
  pcall(function() log("scene camera target "..cm.ViewTarget.Target:GetClass():GetFName():ToString()) end)
  pcall(function() log("scene camera fade "..tostring(cm.FadeAmount).." on "..tostring(cm.bEnableFading)) end)
 end)
 for _,c in ipairs({"BP_GroupParty_C","BP_DynamicMapLoader_C","BP_StartPointAndTravellers_C","BP_ArrivalPoint_C"}) do
  for i,o in ipairs(FindAllOf(c) or {}) do if i<=20 then pcall(function()
   local l=o:K2_GetActorLocation();local n="";pcall(function() n=o.LevelStreaming.PackageNameToLoad:ToString().." shown "..tostring(o.LevelStreaming:IsLevelVisible()) end)
   log(string.format("scene where %s %.0f,%.0f,%.0f %s",c,l.X,l.Y,l.Z,n)) end) end end
 end
 for _,f in ipairs({"GetSkyName","GetWeatherName","GetCameraName"}) do pcall(function() log("scene "..f.." "..str(gm[f](gm))) end) end
 for _,c in ipairs({"BP_VisualTrail_C","BP_TrailSpawner_C","BP_StreamingController_C","BP_VistaStreaming_C","BP_DynamicMapLoader_C","BP_TrailPausingController_C","BP_TrailTraveller_C","BP_PostLocationWalking_C","BP_StreamingTokensController_C","BP_Atmosphere_C","BP_TimeOfDay_C","BP_Sky_C","BP_Fog_C","BP_GameSky_C","BP_Weather_C","BP_CameraManager_C","BP_ActiveCameraHandle_C","BP_GroupParty_C","BP_TransitionLoader_C","BP_TrailVisualEffects_C","DirectionalLight","SkyLight","PostProcessVolume"}) do
  local list=FindAllOf(c) or {}
  log("scene "..c.." count "..#list)
  local o=list[1]
  if o and o:IsValid() then
   local cls=o:GetClass()
   pcall(function() cls:ForEachProperty(function(p)
    local name,kind=p:GetFName():ToString(),p:GetClass():GetFName():ToString()
    if name=="UberGraphFrame" then return end
    local v="?"
    pcall(function()
     local x=o[name]
     if kind=="ArrayProperty" then v="#"..#x
     elseif kind=="ObjectProperty" or kind=="ClassProperty" then v=x:IsValid() and x:GetFName():ToString():gsub("_%d+$","") or "none"
     elseif kind=="NameProperty" or kind=="StrProperty" then v=x:ToString()
     elseif kind=="StructProperty" then v="{}"
      pcall(function() v=string.format("%.0f,%.0f,%.0f",x.X,x.Y,x.Z) end)
      pcall(function() v=string.format("rgba %.3f,%.3f,%.3f,%.3f",x.R,x.G,x.B,x.A) end)
     else v=tostring(x) end
    end)
    log("scene "..c.."."..name.." "..tostring(v))
   end) end)
  end
 end
end
local picks={}
for t,k in (expect.picks or ""):gmatch("([^;]+):(%d+)") do picks[t]=tonumber(k)-1 end
-- expect eventinfo=1: what is running when an event that is not a story page comes up: its quest, whether it
-- is paused, and a few of its locals. All of them 0 with pending=true means that no event has started yet.
local eventAges={[1]=1,[2]=1,[3]=1,[5]=1,[10]=1,[20]=1,[39]=1,[41]=1,[80]=1,[200]=1,[398]=1}
local function eventInfo(gm,age)
 if not expect.eventinfo or not eventAges[age] then return end
 local l={}
 local function add(k,fn) local v="error";pcall(function() v=fn() end);table.insert(l,k.."="..tostring(v)) end
 add("title",function() return gm:GetEventTitle():ToString() end)
 add("quest",function() local q=gm:GetEventQuest();local r=tostring(q);pcall(function() r=q.Name:ToString() end);pcall(function() r=q:ToString() end);return r end)
 add("paused",function() return gm:IsEventPaused() end)
 add("pending",function() return gm:HasPendingEvents() end)
 add("menu",function() return #gm:GetEventMenuOptions() end)
 for _,v in ipairs({"CurrentDay","Char1","RandomChar","Party","PartySize"}) do add(v,function() return gm:GetEventVariable(FName(v)) end) end
 add("complete",function() return gm:GetEventsCompleteCount() end)
 add("transition",transitionState)
 log("event info age "..age.." "..table.concat(l," "))
end
-- A damaged cargo cell can displace a reward and block the next event.
local function repack(gm)
 if not gm:GetHasInventoryUnplaced() then return end
 -- Inventory is one-based in Lua and zero-based in OTGameMode. Move one item
 -- per tick and reacquire the list before touching another. Never discard.
 for i,o in ipairs(gm:GetInventoryItems()) do
  local pos=o:get().Position
  if pos.X<0 or pos.Y<0 then
   for y=0,9 do for x=0,15 do
    local p={X=x,Y=y}
    if gm:DoesInventoryFit(i-1,p,0) then
     gm:MoveInventoryItem(i-1,p,0)
     log("repacked "..i.." at "..x..","..y.." unplaced="..tostring(gm:GetHasInventoryUnplaced()))
     return
    end
   end end
  end
 end
 if items.care(gm,true) then return end
 fail("unplaced cargo blocks travel and no upright slot was found")
end

-- expect places=1 or tour=1 (-Offscreen): a frame of a place. A tour leaves out the HUD: its frames are the
-- editor's previews (work/scenery-tour.mjs). empty=1: without the party, its oxen and its wagon, as the stage
-- editor's backdrops. Two scans between hiding and the frame, or they shine through it; and shown again two scans
-- later: with the wagon hidden for good the camera kept its height, and hilly places were seen from under the ground.
hidden={left=0}
function takeShot(gm,what)
 StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString(expect.tour and "Shot" or "Shot ShowUI"),GS:GetPlayerController(gm,0))
 log("requested frame "..what)
end
function showAgain()
 if hidden.left==0 then return end
 hidden.left=hidden.left-1
 if hidden.left==2 then takeShot(hidden.gm,hidden.what) end
 if hidden.left==0 then for _,o in ipairs(hidden) do pcall(function() if o:IsValid() then o:SetActorHiddenInGame(false) end end) end;hidden={left=0} end
end
function placeShot(gm,what)
 if expect.empty then
  local n=0
  for _,c in ipairs({"BP_ItemPartyCharacter_C","BP_ItemOxen_C","BP_ItemWagon_C"}) do for _,o in ipairs(FindAllOf(c) or {}) do pcall(function() if not o.bHidden then o:SetActorHiddenInGame(true);table.insert(hidden,o);n=n+1 end end) end end
  hidden.left=4;hidden.gm=gm;hidden.what=what
  log("hidden for the picture: "..n)
  return
 end
 takeShot(gm,what)
end
-- The party walking out of town. Objects of towns already left can still be there: take the one that walks.
function townWalk()
 local all,found=FindAllOf("BP_PostLocationWalking_C") or {},nil
 for _,w in ipairs(all) do pcall(function() if w:IsValid() and w.IsWalking then found=w end end) end
 return found,#all
end
-- expect clock=N: the whole game N times as fast (SetGlobalTimeDilation), so the picture and the miles stay in
-- step; SetSimTravelScale speeds up the miles only.
local clockNow=1.0
function gameClock(gm,want,why)
 if want==clockNow then return end
 clockNow=want
 log(string.format("clock x%g (%s) %s",want,why,tostring(pcall(function() GS:SetGlobalTimeDilation(gm,want) end))))
end
-- Everything about an event that does not go on, with a frame of it.
local began=os.time()
function stuckReport(gm,why)
 local l={}
 for _,f in ipairs({"IsSimEnabled","GetEventsAllowed","IsEventPaused","GetEventVisualState","GetGameState","HasPendingEvents","GetEventsCompleteCount","GetHasInventoryUnplaced","GetSimTravelScale"}) do local ok,v=pcall(function() return gm[f](gm) end);table.insert(l,f.."="..tostring(ok and v)) end
 pcall(function() table.insert(l,"GamePaused="..tostring(GS:IsGamePaused(gm))) end)
 pcall(function() table.insert(l,"TimeDilation="..tostring(GS:GetGlobalTimeDilation(gm))) end)
 pcall(function() table.insert(l,"RealSeconds="..string.format("%.0f",GS:GetRealTimeSeconds(gm))) end)
 pcall(function() table.insert(l,"GameSeconds="..string.format("%.0f",GS:GetTimeSeconds(gm))) end)
 for _,v in ipairs({"StudioCampaignScene","CurrentDay","Party"}) do pcall(function() table.insert(l,v.."="..tostring(gm:GetEventVariable(FName(v)))) end) end
 log("stuck report ("..why..") "..(os.time()-began).." s after the start: "..table.concat(l," "))
 local seen={}
 for _,w in ipairs(FindAllOf("UserWidget") or {}) do pcall(function() if w:IsValid() and w:IsInViewport() then seen[w:GetClass():GetFName():ToString()..(w:IsVisible() and "" or "(hidden)")]=true end end) end
 local s={};for c in pairs(seen) do table.insert(s,c) end;table.sort(s);log("stuck report windows "..table.concat(s,","))
 -- What holds the game: each controller counts the pauses that are still open (BP_TrailPausingController).
 local held={}
 for _,c in ipairs(FindAllOf("BP_TrailPausingController_C") or {}) do pcall(function() if c:IsValid() then table.insert(held,c:GetFName():ToString().."="..tostring(c:GetActiveTokensCount())) end end) end
 log("stuck report pauses "..table.concat(held,","))
 local t={}
 for _,o in ipairs(FindAllOf("PauseToken") or {}) do pcall(function() if o:IsValid() then table.insert(t,(o:GetFullName():match("([^%.:]+[%.:][^%.:]+)$") or "?")) end end) end
 log("stuck report tokens "..#t.." "..table.concat(t,","):sub(1,600))
 for _,m in ipairs(FindAllOf("WBP_Map_Menu_C") or {}) do pcall(function() if m:IsValid() then log("stuck report map "..m:GetFName():ToString().." viewport="..tostring(m:IsInViewport()).." visibility="..tostring(m:GetVisibility()).." token="..tostring(m.PauseTravelToken and m.PauseTravelToken:IsValid())) end end) end
 log("stuck report text "..eventText():sub(1,500))
 if render then placeShot(gm,"stuck "..why) end
end
-- A hunt that a choice starts (scene-effects.mjs, hunt): the probe turns to the nearest animal and fires.
-- The functions of a class and of what it is made from, with their parameters, and its variables.
function story.names(cls)
 local l={}
 for _=1,4 do
  if not cls or not cls:IsValid() then break end
  local name=cls:GetFName():ToString()
  if name=="Actor" or name=="Object" or name=="UserWidget" then break end
  pcall(function() cls:ForEachFunction(function(f)
   local s=f:GetFName():ToString()
   if s:find("^Execute") or s:find("^Inp") then return end
   local p={}
   pcall(function() f:ForEachProperty(function(x) local q=x:GetFName():ToString();if not q:find("^CallFunc") and not q:find("^K2Node") and not q:find("^Temp") then table.insert(p,q..":"..x:GetClass():GetFName():ToString()) end end) end)
   table.insert(l,name.."."..s.."("..table.concat(p,",")..")")
  end) end)
  pcall(function() cls:ForEachProperty(function(x) table.insert(l,name.."."..x:GetFName():ToString()) end) end)
  local up=nil;pcall(function() up=cls:GetSuperStruct() end);cls=up
 end
 return table.concat(l," ")
end
-- expect huntlook=1: what the sky of a hunt is set to, and only a few seconds of it
function story.sky()
 for _,class in ipairs({"BP_TimeOfDay_C","BP_Weather_C"}) do
  for _,o in ipairs(FindAllOf(class) or {}) do
   local l,c={},o:GetClass()
   for _=1,2 do
    pcall(function() c:ForEachProperty(function(p)
     local k,t=p:GetFName():ToString(),p:GetClass():GetFName():ToString()
     if t=="FloatProperty" or t=="BoolProperty" or t=="IntProperty" or t=="NameProperty" or t=="ByteProperty" then pcall(function() local v=o[k];table.insert(l,k.."="..(t=="NameProperty" and v:ToString() or tostring(v))) end) else table.insert(l,k..":"..t:gsub("Property","")) end
    end) end)
    local up=nil;pcall(function() up=c:GetSuperStruct() end);c=up;if not c or not c:IsValid() then break end
   end
   log("sky "..o:GetFName():ToString().." "..table.concat(l," "):sub(1,3500))
  end
 end
end
-- The stage directions of a scene (stage-nodes.mjs) are playing: nothing to press. expect stageshots=N (-Offscreen):
-- a frame every N ticks, so people can be seen on their way.
function story.staging(gm,n)
 local S,title=story.stage,storyTitles[n] or ("scene "..n)
 if not S or S.n~=n or S.over then S={n=n,ticks=0,began=os.clock(),title=title};story.stage=S;gameClock(gm,1.0,"stage") end
 S.ticks=S.ticks+1
 -- expect probeclass=BP_X_C: whether an event's own Blueprint (VisualScriptName) is running.
 if expect.probeclass and (S.ticks==1 or S.ticks%20==0) then
  local l={};for _,o in ipairs(FindAllOf(expect.probeclass) or {}) do pcall(function() if o:IsValid() then table.insert(l,o:GetFullName()) end end) end
  log(string.format("probe %s in %s tick %d: %d %s",expect.probeclass,title,S.ticks,#l,table.concat(l," ; ")))
 end
 -- expect gamepage=WBP_X_C, gamebutton=Name, gamepress=N: the page of a minigame made in Unreal. A picture before the
 -- press, the press after N ticks (the button's own OnClicked), and a look whether the page is gone.
 if expect.gamepage and not (S.gone and S.ticks>S.gone+20) then
  local page;for _,o in ipairs(FindAllOf(expect.gamepage) or {}) do pcall(function() if o:IsValid() and o:IsInViewport() then page=o end end) end
  local press=tonumber(expect.gamepress or "60")
  if page and not S.seen then S.seen=S.ticks;log("game page up at tick "..S.ticks.." "..page:GetFullName()) end
  if render and page and (S.ticks==press-30 or S.ticks==press-2) then
   StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString("Shot ShowUI"),GS:GetPlayerController(gm,0));log("requested frame game page tick "..S.ticks)
  end
  if page and S.ticks>=press and not S.pressed then
   S.pressed=S.ticks;local ok,e=pcall(function() page[expect.gamebutton].OnClicked:Broadcast() end)
   log("game button "..expect.gamebutton.." pressed at tick "..S.ticks.." "..tostring(ok).." "..tostring(e or ""))
  end
  if S.pressed and not page and not S.gone then S.gone=S.ticks;log("game page gone at tick "..S.ticks) end
  if S.ticks==press and not S.seen then log("game page never came") end
 end
 -- expect stagetrack=1: where people are while they walk, to measure how fast.
 if expect.stagetrack then
  local l={}
  for _,c in ipairs({"BP_ItemEventNPC_C","BP_ItemPartyCharacter_C"}) do for _,o in ipairs(FindAllOf(c) or {}) do pcall(function() local n=o:GetFName():ToString();local x=o:K2_GetActorLocation().X;S.at=S.at or {};if S.at[n]~=x then S.at[n]=x;table.insert(l,n:match("%d+$")..":"..string.format("%.0f",x)) end end) end end
  if #l>0 then log(string.format("stage track %s %.2f %s",title,os.clock()-S.began,table.concat(l," "))) end
 end
 local every=tonumber(expect.stageshots or "0")
 if render and every>0 and S.ticks%every==0 then
  StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString("Shot ShowUI"),GS:GetPlayerController(gm,0))
  log(string.format("requested frame stage %s after %.1f s",title,os.clock()-S.began))
 end
 if S.ticks>=(tonumber(expect.stagemax or "") or 1200) then fail("the stage directions of "..title.." never ended") end
end

function story.hunting(gm,scene)
 local H=story.hunt
 if not H or H.scene~=scene or H.day~=gm:GetDaysTotal() then
  story.hunts=(story.hunts or 0)+1
  -- expect huntshots=99,0: how often to fire in the first hunt, the second …; without it, all the time
  local n=0;for x in (expect.huntshots or ""):gmatch("%d+") do n=n+1;if n==story.hunts then H=tonumber(x) end end
  H={scene=scene,day=gm:GetDaysTotal(),ticks=0,shots=0,most=type(H)=="number" and H or 999,began=os.time()};story.hunt=H
  log("hunt begins in "..(storyTitles[scene%100000%5000] or "?").." day "..H.day)
  trace("hunt "..scene.." begins day "..H.day.." bag "..items.bag(gm))
  gameClock(gm,1.0,"hunt")
 end
 H.ticks=H.ticks+1
 if H.ticks>1600 then stuckReport(gm,"hunt");fail("the hunt does not end");return end
 local m,w=FindFirstOf("BP_HuntingMinigame_C"),FindFirstOf("WBP_Hunting_Menu_C")
 if not m or not m:IsValid() then if H.ticks%40==0 then log("hunt: not loaded after "..H.ticks.." ticks") end return end
 local seen=false;pcall(function() seen=w:IsValid() and w:IsVisible() end)
 if not H.listed then
  H.listed=true
  if expect.huntnames then log("hunt names "..story.names(m:GetClass()):sub(1,14000)) end
 end
 local left="?";pcall(function() left=tostring(m.SecondsRemaining) end)
 local clock=tonumber(left) or 0
 -- The game explains the controls first and waits for a button; then it counts down.
 if not H.from and H.ticks%20==0 then
  for _,p in ipairs(FindAllOf("WBP_Hunting_Controls_Popup_C") or {}) do if p:IsValid() and p:IsVisible() then items.press("WBP_Hunting_Controls_Popup_C","ContinueButton",1,"ConfirmButton");break end end
 end
 if not H.from and H.clock and clock<H.clock then H.from=H.ticks;log("hunt runs from tick "..H.ticks..", clock "..left) end
 H.clock=clock
 -- When the time is up a page counts the meat and waits for a button.
 if H.from and clock<=0 then
  H.done=(H.done or 0)+1
  if H.done==12 and render then placeShot(gm,"hunt result") end
  if H.done>=24 and H.done%12==0 then items.press("WBP_Hunting_Menu_C","ContinueButton",0) end
  return
 end
 local all={}
 for _,a in ipairs(FindAllOf("BP_HuntingActor_C") or {}) do pcall(function() if a:IsValid() then local p=a:K2_GetActorLocation();local hp=1;pcall(function() hp=tonumber(tostring(a.Health)) or 1 end);table.insert(all,{a=a,x=p.X,y=p.Y,hp=hp,name=a:GetFName():ToString()}) end end) end
 if #all>0 and not H.hunter then
  H.hunter=all[1].name
  if expect.huntnames then log("hunt actor names "..story.names(all[1].a:GetClass()):sub(1,9000)) end
 end
 if H.ticks%20==1 then
  local l={};for _,x in ipairs(all) do table.insert(l,string.format("%s %.0f,%.0f health %s",x.name:match("%d+$") or x.name,x.x,x.y,tostring(x.hp))) end
  log("hunt tick "..H.ticks.." menu "..tostring(seen).." left "..left.." shots "..H.shots.." actors "..table.concat(l," | "))
 end
 if render and (H.ticks==30 or H.from and (H.ticks-H.from==20 or H.ticks-H.from==70 or H.ticks-H.from==130)) then placeShot(gm,"hunt") end
 if not H.from then return end
 if expect.huntlook and H.ticks-H.from==24 then story.sky() end
 if expect.huntlook and H.ticks-H.from==30 then local ok,e=pcall(function() m.SecondsRemaining=1 end);log("hunt cut short "..tostring(ok).." "..tostring(e)) end
 local me=nil;for _,x in ipairs(all) do if x.name==H.hunter then me=x end end
 if not me then return end
 local best,far=nil,nil
 for _,x in ipairs(all) do if x~=me and x.hp>0 then local d=(x.x-me.x)^2+(x.y-me.y)^2;if not far or d<far then best,far=x,d end end end
 if not best then return end
 local d=math.sqrt(far);if d<1 then return end
 -- InputMoveDir is what the keys set. Its Y may count the other way: turn it round when the hunter goes away from the animal.
 if H.toY and H.wasY and math.abs(me.y-H.wasY)>5 and (me.y-H.wasY)*H.toY<0 and not H.flipped then H.flipped=true;log("hunt: Y counts the other way") end
 H.wasY=me.y;H.toY=(best.y-me.y)/d
 local ok,e=pcall(function() local v=m.InputMoveDir;v.X=(best.x-me.x)/d;v.Y=H.flipped and -H.toY or H.toY end)
 if not ok and not H.badMove then H.badMove=true;log("hunt: cannot turn: "..tostring(e)) end
 if H.ticks%3==0 and H.shots<H.most then
  local ok2,e2=pcall(function() m:FireGun() end)
  if ok2 then H.shots=H.shots+1 elseif not H.badFire then H.badFire=true;log("hunt: cannot fire: "..tostring(e2)) end
 end
end
-- Drives the car chase (unreal/games/chase.mjs) with the page's own Up and Down, what the keys set. To be won: into the
-- lane that stays free the longest. To be lost: into whoever comes next.
function story.driving(gm,page,P,age)
 local function v(k) local x;pcall(function() x=page[k] end);return x end
 local phase=v("Phase") or 0
 -- To be played with keys: the probe only asks for them ("keys: press Up"), and work/lab-keys.ps1 presses them.
 local keys=P.how=="keys" or P.keys
 local function press(k) if P.held~=k then if P.held then log("keys: release "..P.held) end;if k then log("keys: press "..k) end;P.held=k end end
 if keys then
  P.keys=true
  local s=string.format("up %s down %s phase %.0f",tostring(v("Up")),tostring(v("Down")),phase)
  if s~=P.state then P.state=s;log("chase has "..s..string.format(" y %.0f",v("Y"))) end
  if age==20 then P.level=v("Level");press("Enter") elseif age==24 then press(nil) end
 elseif age==20 then P.level=v("Level");local ok,e=pcall(function() page.DriveButton.OnClicked:Broadcast() end);log("chase: level "..tostring(P.level).." started "..tostring(ok).." "..tostring(e or "")) end
 if phase>1.5 then
  P.ended=(P.ended or 0)+1
  if P.ended==1 then log(string.format("chase over: won %s bumps %.0f way %.2f after %d s",tostring(v("Won")),v("Hits"),v("Way"),os.time()-P.drove)) end
  if P.ended==9 and render then placeShot(gm,"chase over") end
  if keys then if P.ended==1 then press(nil) elseif P.ended==16 then press("SpaceBar") elseif P.ended==18 then P.how=v("Won") and "won" or "lost";press(nil) end;return end
  if P.ended==16 then P.how=v("Won") and "won" or "lost";local ok,e=pcall(function() page.EndButton.OnClicked:Broadcast() end);log("chase: Continue pressed "..tostring(ok).." "..tostring(e or "")) end
  return
 end
 if phase<.5 then return end
 P.drove=P.drove or os.time();P.on=(P.on or 0)+1
 local y,near,hits=v("Y"),v("Near"),v("Hits")
 if P.on%20==1 or hits~=P.hits then log(string.format("chase tick %d way %.2f y %.0f speed %.0f bumps %.0f police %.0f",P.on,v("Way"),y,near,hits,v("PoliceX"))) end
 if render and (P.on==14 or P.on==50 or P.on==90 or hits~=P.hits and P.hits) then placeShot(gm,"chase") end
 P.hits=hits
 local cars={};for i=0,5 do table.insert(cars,{x=v("X"..i),y=v("Y"..i)}) end
 local function meets(s,at) for _,c in ipairs(cars) do if math.abs(c.x+near*s-1190)<370 and math.abs(c.y-at)<74 then return true end end return false end
 local stuck=meets(0,y)
 local best,to=nil,y
 for _,lane in ipairs({624,736,848,960}) do
  local free=1.6
  for s=(stuck and math.abs(lane-y)>40) and .3 or 0,1.6,.05 do
   if meets(s,y+math.max(-520*s,math.min(520*s,lane-y))) then free=s;break end
  end
  local good=((P.how=="won" or keys) and free or -free)*1000-math.abs(lane-y)/50
  if not best or good>best then best,to=good,lane end
 end
 -- Arrow keys on the first half of the way, W and S on the second.
 if keys then local late=v("Way")>.5;press(to<y-45 and (late and "W" or "Up") or to>y+45 and (late and "S" or "Down") or nil);return end
 pcall(function() page.Up=to<y-45;page.Down=to>y+45 end)
end
-- A minigame made in Unreal (unreal-minigames.mjs). expect gameplay=won,lost: how to play the first, the second one …
-- (won when nothing is said). The test page (unreal/games/won-lost.mjs) has a button for each; the car chase is driven.
function story.playing(gm,scene)
 local P=story.play
 if not P or P.scene~=scene or P.over then
  story.plays=(story.plays or 0)+1
  local how,n="won",0;for x in (expect.gameplay or ""):gmatch("%a+") do n=n+1;if n==story.plays then how=x end end
  P={scene=scene,ticks=0,how=how,began=os.time()};story.play=P
  log("made game begins in "..(storyTitles[scene%100000%5000] or "?").." day "..gm:GetDaysTotal()..", to be "..how)
  trace("made "..scene.." begins "..how);gameClock(gm,1.0,"made game")
  if not story.signed then
   story.signed=true;local c=gm:GetClass()
   for _=1,4 do pcall(function() c:ForEachFunction(function(f) local s=f:GetFName():ToString();if s=="GetEventVariable" or s=="SetMenuOption" or s=="SetEventContinue" then local l={};f:ForEachProperty(function(x) table.insert(l,x:GetFName():ToString()..":"..x:GetClass():GetFName():ToString()) end);log("signature "..s.." "..table.concat(l,",")) end end) end);pcall(function() c=c:GetSuperStruct() end) end
  end
 end
 P.ticks=P.ticks+1
 if P.ticks>1600 then stuckReport(gm,"made game");fail("the made game does not end");return end
 local page,kind=nil,nil
 for _,k in ipairs({"WBP_StudioWonLost_C","WBP_StudioChase_C"}) do for _,o in ipairs(FindAllOf(k) or {}) do pcall(function() if o:IsValid() and o:IsInViewport() then page,kind=o,k end end) end end
 if not page then
  if P.seen and not P.gone then P.gone=P.ticks;log("made game page gone at tick "..P.ticks) end
  if P.ticks%40==0 then log("made game: no page after "..P.ticks.." ticks, options "..#gm:GetEventMenuOptions()) end
  return
 end
 if not P.seen then P.seen=P.ticks;log("made game page up at tick "..P.ticks.." "..kind) end
 local age=P.ticks-P.seen
 if render and age==12 then placeShot(gm,"made game") end
 if kind=="WBP_StudioWonLost_C" then
  if age==20 then local ok,e=pcall(function() page[P.how=="won" and "WonButton" or "LostButton"].OnClicked:Broadcast() end);log("made game: pressed "..P.how.." "..tostring(ok).." "..tostring(e or "")) end
  return
 end
 story.driving(gm,page,P,age)
end
function story.hunted(gm)
 local H=story.hunt;H.over=true
 local v={};for _,k in ipairs({"Meat","Pelts","Limit"}) do v[k]=0;pcall(function() v[k]=gm:GetEventVariable(FName("StudioGame"..k)) end) end
 -- StudioGameMeat is what they carry home; the pelts tell a cut from a whole catch.
 local s="meat "..v.Meat.." pelts "..v.Pelts.." carried "..v.Meat.." seconds "..(os.time()-H.began).." shots "..H.shots
 log("hunt over: "..s);trace("hunt "..H.scene.." ends "..s.." bag "..items.bag(gm))
end
-- Which button to press on a page of a table game (public/table-games.mjs): stay on 16, bet on each number in turn,
-- and walk away after expect rounds=N pages.
function story.gamePick(gm,game,text)
 local over=game>tonumber(expect.rounds or "5")
 if text:find("Stay",1,true) then return gm:GetEventVariable(FName("StudioGameYou"))>15 and 1 or 0 end
 if text:find(" on 20",1,true) then return over and 3 or game%3 end
 if text:find("Number 20",1,true) then return game%3 end
 return over and 1 or 0
end
local function storyEvent(gm)
 local menu=#gm:GetEventMenuOptions()
 local text=eventText()
 local scene=0
 pcall(function() scene=gm:GetEventVariable(FName("StudioCampaignScene")) end)
 -- A result page can hand off to the family menu in the same event.
 if expect.familyhub and gm:GetEventVariable(FName("LifePair0"))>0 then
  -- Native menu arrays can report zero while Slate already shows buttons.
  if text:find("Hit the trail",1,true) and text:find("Family tree",1,true) then
   if story.hubDay~=gm:GetDaysTotal() then
    story.hubDay=gm:GetDaysTotal()
    log("family hub day "..story.hubDay.." "..text:sub(1,400))
    gm:SetMenuOption(text:find("Secret affair",1,true) and 3 or 2)
   end
   return
  end
  scene=0
 end
 if scene>=2000000000 then return story.staging(gm,scene-2000000000) end
 if scene>=1500000000 then return story.playing(gm,scene) end
 if scene>=1000000000 then return story.hunting(gm,scene) end
 if story.play and not story.play.over then local P=story.play;P.over=true;log("made game over: scene number "..scene.." after "..P.ticks.." ticks");trace("made "..P.scene.." ends "..P.how.." seconds "..(os.time()-P.began)) end
 if scene>0 and story.hunt and not story.hunt.over then story.hunted(gm) end
 if scene>0 and story.stage and not story.stage.over then story.stage.over=true;log(string.format("ok  stage directions of %s ended after %.1f s, %d ticks",story.stage.title,os.clock()-story.stage.began,story.stage.ticks)) end
 -- A page of a minigame (scene-effects.mjs, minigame): the first digits count its pages, the rest is its choice.
 local game=scene>=100000 and scene//100000 or nil
 local title=scene>0 and (storyTitles[scene] or (game and "page "..game.." of the game in "..(storyTitles[scene%100000%5000] or "?")) or ("scene "..scene)) or nil
 -- Two other events can come on one day: each time the game enters the event state counts as one.
 local key=(title or "other"..(story.visit or 0)).."#"..scene.."#"..gm:GetDaysTotal()
 if key~=story.key then
  if (story.again or 0)>0 then log("the page took its choice after pressing "..story.again.." more times");story.again=0 end
  story.key=key;story.waiting=0;story.age=0;story.shown=0;story.shot=nil;story.late=nil
  if title then
   story.count=story.count+1
   -- Does the game tell what a page says? (docs/FINDINGS.md, Minigames)
   if expect.pagedata and not story.asked then
    story.asked=true
    local ok,d=pcall(function() return gm:GetDisplayPageData() end);log("page data "..tostring(ok).." "..type(d).." "..tostring(d))
    pcall(function() d:GetClass():ForEachProperty(function(x) log("page data field "..x:GetFName():ToString()) end) end)
    for _,k in ipairs({"Text","Title","Body","Description","DisplayText","PageText","Message","Options"}) do pcall(function() local v=d[k];if v~=nil then log("page data "..k.." = "..tostring(v).." "..(pcall(function() return v:ToString() end) and v:ToString() or "")) end end) end
   end
   log(string.format("story page %d %s at %s day %d options %d text %s",story.count,title,locName(gm),gm:GetDaysTotal(),menu,text:gsub("[\r\n]+"," | "):sub(1,400)))
   local wagon="?";pcall(function() wagon=gm:GetWagonDamagePercent() end)
   if game then
    local v={};for _,k in ipairs({"Roll","In","Out","Luck","Good","Pulls","You","Dealer","Bet","Stop"}) do pcall(function() table.insert(v,k.." "..tostring(gm:GetEventVariable(FName("StudioGame"..k)))) end) end
    trace(string.format("game %d money %d %s",scene,gm:GetMoneyAmount(),table.concat(v," ")))
   else trace(string.format("page %d day %d money %d party %d wagon %s options %d",scene,gm:GetDaysTotal(),gm:GetMoneyAmount(),gm:GetCharacterCount(),tostring(wagon),menu)) end
   if scene<10000 then story.scenes=(story.scenes or 0)+1 end
   log("story page miles "..(gm:GetMilesTraveled()-(story.startMiles or 0)))
   log("story page seconds "..(os.time()-began))
   local d="?";pcall(function() d=gm:GetEventVariable(FName("CurrentDay")) end);log("story page CurrentDay="..tostring(d))
  end
 end
 story.age=story.age+1
 -- A campaign's page that is still there 20 ticks (3 s) after its choice did not take it: press the same choice
 -- again, as a player would. (Classic journeys keep the scene's number in the stock morning that follows.)
 if title and story.chosen[key] and not expect.storystock then
  local since=story.age-(story.chosenAge or story.age)
  if since>=20 and since%20==0 then
   -- In a minigame a choice can be closed (no money for another round): then the next one, down to leaving.
   if game then story.choice=(story.choice+1)%4
   elseif since==20 then local ok,e=pcall(stuckReport,gm,"choice not taken in "..title);if not ok then log("stuck report failed: "..tostring(e)) end end
   log("choice "..((story.choice or 0)+1).." in "..title.." not taken after "..since.." ticks, pressing it again")
   story.again=(story.again or 0)+1;gm:SetMenuOption(story.choice or 0)
  end
  if since>=400 then fail("the page "..title.." does not take its choice") end
  return
 end
 if title then gameClock(gm,1.0,"story page") end
 if not title then eventInfo(gm,story.age) end
 if not title and menu==0 and gm:GetEventVariable(FName("Party"))==0 and gm:HasPendingEvents() and not gm:IsEventPaused() and gm:GetEventVariable(FName("CurrentDay"))==0 then
  -- Pending is not a page. Never send a choice or EndEvent to a queued morning.
  story.waiting=(story.waiting or 0)+1
  if not render and story.waiting>=12 and story.waiting%4==0 then repack(gm) end
  if story.waiting==10 then log("pending sim="..tostring(gm:IsSimEnabled()).." paused="..tostring(GS:IsGamePaused(gm)).." allowed="..tostring(gm:GetEventsAllowed())) end
  if story.waiting==tonumber(expect.resumeafter or "10") and not gm:IsSimEnabled() and gm:GetEventsAllowed() and not GS:IsGamePaused(gm) then
   log("resuming disabled simulation for queued event")
   gm:SetSimEnabled(true)
  end
  if story.waiting>=160 then fail("pending event never started") end
  return
 end
 if (story.waiting or 0)>0 then story.age=1 end
 story.waiting=0
 -- Other pages (the rest prompt, arrivals) continue every tick, as work/six.lua does; ending them
 -- early cancels a rest. A story page waits a moment, then takes its first choice.
 -- Rendered runs (-Offscreen): a game-rendered frame of each story page once it has settled.
 -- Ticks the page's widgets have been on screen (none during the day-change transition).
 if title and #text>0 then story.shown=story.shown+1 end
 -- A page not on screen: which top-level widgets are (in the viewport and visible).
 if title and story.shown==0 and (story.age==5 or story.age==38) then
  local seen={}
  for _,w in ipairs(FindAllOf("UserWidget") or {}) do
   pcall(function() if w:IsValid() and w:IsInViewport() then seen[w:GetClass():GetFName():ToString()..(w:IsVisible() and "" or "(hidden)")]=true end end)
  end
  local l={};for c in pairs(seen) do table.insert(l,c) end;table.sort(l)
  log("page not on screen; in viewport: "..table.concat(l,","))
 end
 -- (once the page has been on screen a while: a frame taken during the fade-in is black)
 -- expect linger=N: N ticks on screen first (weather takes a while to build up)
 local settled=story.shown==tonumber(expect.linger or "20") or (story.shown<20 and story.age==150)
 if title and render and settled and not story.shot and (game or 0)<=6 then
  StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString("Shot ShowUI"),GS:GetPlayerController(gm,0))
  log("requested frame story "..title);story.shot=story.age
  if expect.scenery then log("world drawn "..worldDrawn(gm)) end
  if expect.stageinfo then stageInfo(gm,title) end
 end
 if title and story.age==5 and worldDrawn(gm)=="false" then log("world not drawn behind "..title.." (a menu is still open)") end
 if title and expect.scenery and story.age==5 and not story.dumped then story.dumped=true;sceneryDump(gm) end
 if title and story.age<(render and (game or 0)<=6 and (story.shot or 999)+6 or 6) then return end
 -- The travel screen can still be coming back after a town: wait (up to 6 s) until the page is there.
 if title and story.shown==0 and story.age<40 then return end
 if title and story.shown>0 and story.age>8 and not story.late and not render then story.late=true;log("page came on screen after "..(story.age-1).." ticks") end
 if title and not story.chosen[key] then story.chosen[key]=true;story.chosenAge=story.age;local k=picks[title] or (game and story.gamePick(gm,game,text)) or 0;story.choice=k;if game then trace("gametext "..scene.." "..text:gsub("[\r\n]+"," | ")) end;gm:SetMenuOption(k);if not game then trace("pick "..scene.." "..k) end;log("story chose "..(k+1).." in "..title.." (page on screen "..story.shown.." ticks)");story.shot=nil;return end
 -- An event without a title is left alone: it is the game's worn wagon (Trigger/E_WagonWearFallout), a
 -- speech bubble and then a wait of 20 real seconds in which the wagon stands. Continuing or ending it
 -- during that wait leaves the wagon standing for good, on the unmodified trail too.
 local untitled=false
 if not title then pcall(function() untitled=gm:GetEventTitle():ToString()=="" end) end
 if untitled and story.age<260 then
  if story.age==1 then log("untitled event day "..gm:GetDaysTotal().." left to play") end
  story.handsOff=n+150;story.handsMiles=gm:GetMilesTraveled()
  return
 end
 -- expect places=1: the campaign's own pages for arriving and leaving are logged, photographed (-Offscreen)
 -- and left on screen long enough for that, instead of being pressed away at once.
 if (expect.places or expect.tour) and not title then
  local t="";pcall(function() t=gm:GetEventTitle():ToString() end)
  if t:find("^ARRIVING AT ") or t:find("^LEAVING ") then
   if story.placeKey~=key then story.placeKey=key;story.place=0 end
   -- The leaving event waits (TryMoving) for the party to walk out of town, which stands still in the lab
   -- (docs/FINDINGS.md, open question 1): skip the walk, then the event asks for the road and shows its page.
   if t:find("^LEAVING ") then
    -- The game's leaving events hide the HUD for 65 real seconds (PostLocationHideHUDTime) while the party walks
    -- out, then ask for the road (SelectRoute), then show the page. Continue cuts the wait short.
    if story.place==0 and story.age>=20 and story.age%5==0 then gm:SetEventContinue() end
    if story.place==0 and story.age==60 then
     local pick=nil
     for _,o in ipairs(gm:GetRouteOptions()) do local r=db:GetRoute(o:get(),gm);if r.Distance<9999 and (not pick or r.Name:ToString()==expect.prefer) then pick=o:get();placeRoad={r.Name:ToString(),r.Distance,gm:GetMilesTraveled()} end end
     if pick then gm:SetRoute(pick);log(t.." chose "..placeRoad[1]) else log(t.." has no road to choose") end
    end
    if story.place==0 and story.age%10==5 then
     local l={}
     for _,f in ipairs({"IsSimEnabled","IsEventPaused","GetEventVisualState","GetGameState","HasPendingEvents"}) do local ok,v=pcall(function() return gm[f](gm) end);table.insert(l,f.."="..tostring(ok and v)) end
     if story.age%50==5 then log(t.." at "..story.age.." ticks: "..table.concat(l," ").." transition "..transitionState()) end
     pcall(function() gm:SetSimEnabled(true) end)
     pcall(function() if gm:IsEventPaused() then gm:ResumeEvent() end end)
    end
    pcall(function() local w=FindFirstOf("BP_PostLocationWalking_C");if valid(w) and w.IsWalking then w.DistanceToUnpause=-1.0;w:Update();if not story.walkOut then story.walkOut=true;log("walk out of town skipped for "..t) end end end)
   end
   -- The page's own words are not in eventText (nor are a story page's); its Continue button is.
   if text:find("CONTINUE",1,true) then story.place=story.place+1 end
   -- The wagon walks up to the town in its own time (over 20 s) before the page comes.
   if story.place==0 then gameClock(gm,tonumber(expect.clock or "1")*1.0,"approach") else gameClock(gm,1.0,"page") end
   -- Not pushed along: the approach to the town is part of the picture.
   if story.place==1 then log("place page "..t.." after "..story.age.." ticks") end
   if render and expect.places and story.place==14 then placeShot(gm,"place "..t) end
   if story.place<(expect.places and 20 or 2) and story.age<150 then return end
   -- After its Continue: a second page, if there is one (a town that lets one traveler get well).
   if expect.places and t:find("^ARRIVING AT ") and (story.place2 or 0)<20 then
    if story.place2Key~=key then story.place2Key=key;story.place2=0;gm:SetEventContinue();return end
    story.place2=story.place2+1
    if story.place2==14 then
     log("after "..t.." the page shows "..text:gsub("[\r\n]+"," | "):sub(1,200))
     if render then placeShot(gm,"place 2 "..t) end
    end
    if story.place2<20 then return end
   end
   if story.place==0 and story.age==150 then
    if gm:IsEventPaused() then gm:SetEventModelTravelProgress(1.0);gm:ResumeEvent() end
    log("place page "..t.." never on screen; text "..text:sub(1,300)) end
  end
 end
 gm:SetEventContinue()
 if gm:IsEventPaused() then gm:SetEventModelTravelProgress(1.0);gm:ResumeEvent() end
 -- Any other event (a town arrival, the stock morning's speech bubbles): named in the log, continued
 -- every tick, its first choice taken now and then, and ended only if it is still there after 40
 -- ticks. Story pages are told apart by StudioCampaignScene, set before the page shows.
 if not title and story.age==3 then
  local t,d="?","?";pcall(function() t=gm:GetEventTitle():ToString() end);pcall(function() d=gm:GetEventVariable(FName("CurrentDay")) end)
  log("other event "..t.." day "..gm:GetDaysTotal().." (morning event local CurrentDay="..tostring(d)..")")
 end
 -- After a journey's scene the same event goes on with the stock morning: treated the same way.
 local age=title and story.age-(story.chosenAge or story.age)-20 or story.age
 if age>0 and age%10==0 then gm:SetMenuOption(0) end
 if age>0 and age%40==0 then
  if age==40 or age==200 then local ok,e=pcall(stuckReport,gm,"tick "..age);if not ok then log("stuck report failed: "..tostring(e)) end end
  log("event stuck, ending it");gm:EndEvent()
  -- Seen on the original trail, with and without our packs: after a day change an event is waiting and never
  -- starts. The title then reads "Reunited", which is only leftover text (docs/FINDINGS.md, open question 3).
  -- Say so and stop, instead of running out the clock.
  if age>=400 then local t="?";pcall(function() t=gm:GetEventTitle():ToString() end);fail("an event does not start or does not close (title \""..t.."\"), run again") end
 end
end

-- Items (own-items.mjs). expect buy=Key:stacks,...  goes in the cart of the starting shop.
-- expect use=day:Key:who,...  uses one on the road or in town from that day on: who is a traveler (1..4),
-- or 0 for an item that works for everyone. Both only call what the shop and the bag call.
items={}
-- What a click on a button of a screen calls. The function can carry an older name of the button (handler).
function items.press(class,button,event,handler)
 for _,w in ipairs(FindAllOf(class) or {}) do
  if w:IsValid() and w:IsVisible() then
   local b=w[button]
   if not b or not b:IsValid() then log("no button "..class.."."..button);return false end
   local ok,e=pcall(function() w["BndEvt__"..(handler or button).."_K2Node_ComponentBoundEvent_"..event.."_OnClicked__DelegateSignature"](w,b) end)
   log("pressed "..class.."."..button.." "..tostring(ok).." "..tostring(e));return ok
  end
 end
 log("no visible "..class);return false
end
-- The game answers with the name on the screen. expect itemnames=Key:Name,... turns the story's own back into keys.
function items.name(id,gm)
 if not items.keys then items.keys={};for k,name in (expect.itemnames or ""):gmatch("([%w_]+):([^,]+)") do items.keys[name]=k end end
 local ok,v=pcall(function() return db:GetItem(id,gm).Name:ToString() end)
 if not ok then return "?" end
 return items.keys[v] or v:gsub("%W","")
end
function items.bag(gm)
 local l={}
 for _,o in ipairs(gm:GetInventoryItems()) do local x=o:get();table.insert(l,items.name(x.Item,gm).."="..tostring(x.Count).."@"..x.Position.X..","..x.Position.Y) end
 return table.concat(l," ")
end
function items.shop(gm)
 local names,ids={},{}
 for _,o in ipairs(gm:GetShopItems()) do local id=o:get().Item;local name=items.name(id,gm);table.insert(names,name);ids[name]=id end
 log("shop list "..table.concat(names,","))
 local cost={}
 for name,id in pairs(ids) do local ok,v=pcall(function() return gm:GetShopItemStackCost(id) end);table.insert(cost,name.."="..tostring(ok and v or "?")) end
 table.sort(cost);log("shop prices "..table.concat(cost," "))
 if not expect.buy then return end
 for key,count in expect.buy:gmatch("([%w_]+):(%d+)") do
  ids[key]=ids[key] or ids[(key:gsub("^Item",""))] -- the game's own answer with their name on the screen
  if not ids[key] then fail("the shop does not sell "..key);return end
  local total=gm:GetShoppingCartTotal()
  for i=1,tonumber(count) do gm:ShopAddItem(ids[key]) end
  -- The cart takes only what fits in the wagon.
  local paid,one=gm:GetShoppingCartTotal()-total,gm:GetShopItemStackCost(ids[key])
  local fits=one>0 and math.floor(paid/one+0.5) or tonumber(count)
  log("cart "..fits.." x "..key.." costs "..paid.." dollars"..(fits<tonumber(count) and " (no room for "..(tonumber(count)-fits).." more)" or ""))
 end
end
-- expect care=N (how many places wide the wagon is): look after the wagon as a player does. Wear breaks places
-- and pushes out what lay there. A toolbox repairs one place per piece. When nothing fits (stuck), turn the loose
-- thing or make room by shifting one other thing, and only then leave it behind. One step per call.
function items.care(gm,stuck)
 local wide=tonumber(expect.care or "");if not wide then return false end
 local damage=gm:GetWagonDamage({});local list={}
 for i=1,#damage do local v=damage[i];if type(v)~="number" then v=v:get() end;list[i]=v end
 local shown=table.concat(list,"");if shown~=items.damage then items.damage=shown;log("wagon places "..shown) end
 for k,v in ipairs(list) do if v==1 or v==2 then -- 3 is a place this wagon never had, such as the foot of a mast
  for i,o in ipairs(gm:GetInventoryItems()) do if items.name(o:get().Item,gm)=="Toolbox" then
   local before=o:get().Count
   gm:UseWagonRepairItem(i-1,(k-1)%wide,(k-1)//wide)
   local now=gm:GetWagonDamage({})[k];if type(now)~="number" then now=now:get() end
   log(string.format("repaired place %d,%d of the wagon: %s -> %s, toolbox had %d",(k-1)%wide,(k-1)//wide,tostring(v),tostring(now),before))
   if now~=v then return true end
   items.noRepair=(items.noRepair or 0)+1;break
  end end
 end end
 if not stuck then return false end
 local all={}
 for i,o in ipairs(gm:GetInventoryItems()) do local x=o:get();table.insert(all,{i=i-1,x=x.Position.X,y=x.Position.Y,name=items.name(x.Item,gm),count=x.Count}) end
 local high=#list//wide
 local function room(i) for r=0,3 do for y=0,high-1 do for x=0,wide-1 do if gm:DoesInventoryFit(i,{X=x,Y=y},r) then return x,y,r end end end end end
 for _,a in ipairs(all) do if a.x<0 or a.y<0 then
  local x,y,r=room(a.i)
  if x then gm:MoveInventoryItem(a.i,{X=x,Y=y},r);log("turned "..a.name.." by "..r.." and put it at "..x..","..y);return true end
  for _,b in ipairs(all) do if b.x>=0 and b.y>=0 then
   for r2=0,1 do for y2=0,high-1 do for x2=0,wide-1 do
    if (x2~=b.x or y2~=b.y) and gm:DoesInventoryFit(b.i,{X=x2,Y=y2},r2) then
     gm:MoveInventoryItem(b.i,{X=x2,Y=y2},r2)
     x,y,r=room(a.i)
     if x then log("shifted "..b.name.." to "..x2..","..y2.." to make room");gm:MoveInventoryItem(a.i,{X=x,Y=y},r);log("put "..a.name.." at "..x..","..y);return true end
     gm:MoveInventoryItem(b.i,{X=b.x,Y=b.y},0)
    end
   end end end
  end end
 end end
 local l={};for _,a in ipairs(all) do if a.x<0 or a.y<0 then table.insert(l,a.count.." "..a.name) end end
 log("left behind, no room: "..table.concat(l,", "));gm:DiscardUnpackedInventory()
 return true
end
-- expect restock=Flour:pounds,Toolbox:pieces,keep:dollars: in a later town, buy up to that many when half of it is
-- gone, and keep some money back for the story. Returns true while the shop is being visited.
function items.wants(gm)
 local have,want={},{}
 for _,o in ipairs(gm:GetInventoryItems()) do local x=o:get();local k=items.name(x.Item,gm);have[k]=(have[k] or 0)+x.Count end
 for k,v in (expect.restock or ""):gmatch("(%w+):(%d+)") do if k=="keep" then items.keep=tonumber(v) elseif (have[k] or 0)<tonumber(v)/2 then table.insert(want,{k,tonumber(v)-(have[k] or 0),have[k] or 0}) end end
 return want
end
function items.enter(gm,loc)
 if not expect.restock or loc==expect.start or (items.stocked or {})[loc] then return false end
 items.stocked=items.stocked or {};items.stocked[loc]=true
 local want=items.wants(gm);if #want==0 then return false end
 log(string.format("day %d, %s: into the shop with $%d for %s",gm:GetDaysTotal(),loc,gm:GetMoneyAmount(),want[1][1].." (has "..want[1][3]..")"))
 items.visit=0;items.open=0;items.held=0;gm:SetLocationShopEnter();return true
end
function items.restock(gm)
 items.visit=items.visit+1
 -- The shop switches the scenery off at the end of its opening. The paper that plays on arriving can hold that up.
 -- Leave before it and the scenery stays off: the next scenes then have a black background (docs/FINDINGS.md). So
 -- wait until the paper is gone (state 9 or 10) and the scenery is off, as in the first shop.
 local paper=transitionState()
 if worldDrawn(gm)=="false" and (paper=="9" or paper=="10" or paper=="none") then items.open=(items.open or 0)+1 else items.open=0 end
 if items.visit==24 and (items.open or 0)<6 and (items.held or 0)<60 then items.held=(items.held or 0)+1;items.visit=23;return end
 if items.visit==24 then log("the town shop: open for "..(items.open or 0).." ticks, waited "..(items.held or 0).." more, paper "..paper) end
 if items.visit==16 and render then placeShot(gm,"town shop") end
 if items.visit==24 then
  local ids={};for _,o in ipairs(gm:GetShopItems()) do local id=o:get().Item;ids[items.name(id,gm)]=id end
  for _,w in ipairs(items.wants(gm)) do
   local id,got,left=ids[w[1]],0,w[2]
   while id and left>0 do
    local before=gm:GetShoppingCartTotal()
    if gm:GetMoneyAmount()-before-gm:GetShopItemStackCost(id)<(items.keep or 0) then log("no money for more "..w[1]);break end
    gm:ShopAddItem(id)
    if gm:GetShoppingCartTotal()==before then log("no room or no stock for more "..w[1]);break end
    got=got+1;left=left-(({Flour=175,Clothes=10,Medicine=3,Toolbox=3})[w[1]] or 1)
   end
   log(id and ("cart "..got.." x "..w[1]) or ("the shop has no "..w[1]))
  end
 end
 if items.visit==30 then
  local total=gm:GetShoppingCartTotal()
  if total>0 then gm:ShopCheckout();trace("shop "..total) else gm:ShopCancel() end -- (choices-verify.mjs takes it off the money)
  log("left the shop after paying $"..total..", state "..gm:GetGameState().." bag "..items.bag(gm))
 end
 if items.visit>90 then fail("the town shop did not close");items.visit=nil end
end
-- With expect care: fresh clothes at hygiene 1 or less, medicine for a traveler at health 3 or less, one a call.
-- Clothes first and each with a wait of its own: somebody is ill nearly all the time once they are dirty, and then
-- medicine took every turn and the clothes stayed in the bag.
-- Both are asked of the game by their number (the order of EStat, items.stats).
items.nursed={}
function items.nurse(gm)
 if not expect.care then return false end
 for _,m in ipairs({{"Clothes",10,1,"hygiene"},{"Medicine",8,3,"health"}}) do
  for _,o in ipairs(gm:GetInventoryItems()) do local id=o:get().Item
   if items.name(id,gm)==m[1] then
    -- The one who needs it most, as a player would choose.
    local who,low
    for c=0,gm:GetCharacterCount()-1 do
     local ok,v=pcall(function() return gm:GetCharacterStat(c,m[2],false) end)
     local can=false;pcall(function() can=gm:GetCanCharacterUseItem(id,c,{}) end)
     if ok and can and tonumber(v) and v<=m[3] and (not low or v<low) then who,low=c,v end
    end
    if who and (items.nursed[m[1]] or -99)<n-60 then
     items.nursed[m[1]]=n;gm:UseItemID(id,who)
     log(string.format("day %d: %s for traveler %d, %s %s -> %s",gm:GetDaysTotal(),m[1],who+1,m[4],tostring(low),tostring(gm:GetCharacterStat(who,m[2],false))));return true
    end
    break
   end
  end
 end
 return false
end
function items.describe()
 for _,f in ipairs({"UseItem","UseItemID","GetItemUseOptions","GetCanCharacterUseItem","GetCharacterStat","GetShopItemStackCost"}) do params("/Script/TOTSimulation.OTGameMode:"..f) end
 for _,f in ipairs({"InventoryItem","ItemUse","CharacterData"}) do params("/Script/TOTSimulation."..f) end
end
-- expect vitals=1: at each change of day, how everybody is and how many days the game counts until its winter.
function items.vitals(gm,when)
 local d,e,on={},{},{};local w="?"
 local ok,err=pcall(function() gm:GetDaysUntilWinter(d,e,on);w=tostring(d.Days).." intensity "..tostring(e.EffectIntensity).." enabled "..tostring(on.bWinterEnabled) end)
 log("vitals "..when.." days until winter "..w..(ok and "" or " "..tostring(err):sub(1,200)))
 for c=0,gm:GetCharacterCount()-1 do
  local t={}
  for _,k in ipairs({8,9,10,11}) do pcall(function() table.insert(t,k.."="..tostring(gm:GetCharacterStat(c,k,false))) end) end
  pcall(function() local d=gm:GetCharacterData(c);for _,q in ipairs({"DeathStatChange","AbandonState","StatusEffects"}) do pcall(function() local v=d[q];local y;pcall(function() y=v:ToString() end);table.insert(t,q.."="..tostring(y or v)) end) end end)
  log("vitals "..when.." "..(c+1).." "..table.concat(t," "))
 end
end
-- All stats of all travelers as JSON. The game takes a stat as a number, so the names come from its own enum.
function items.enum()
 local fn=StaticFindObject("/Script/TOTSimulation.OTGameMode:GetCharacterStat")
 fn:ForEachProperty(function(p)
  if p:GetFName():ToString()~="Stat" then return end
  local e=p:GetEnum();items.STATS={}
  e:ForEachName(function(name,value)
   local k=name:ToString():match("::(.+)$") or name:ToString()
   if not k:find("MAX$") and k~="None" then table.insert(items.STATS,{k,value}) end
  end)
 end)
end
function items.stats(gm,when)
 if items.STATS==nil then
  local ok,e=pcall(items.enum)
  -- The order of the names in the program file, which is also the order in a save.
  if not ok or not items.STATS or #items.STATS==0 then
   items.STATS={}
   for i,k in ipairs({"Carpentry","Medical","Shooting","Wayfinding","Loyalty","Attitude","Wit","Composure","Health","Morale","Hygiene","Stamina"}) do table.insert(items.STATS,{k,i-1}) end
  end
  local l={};for _,s in ipairs(items.STATS) do table.insert(l,s[1].."="..s[2]) end
  log("stat numbers "..tostring(ok).." "..tostring(e).." "..table.concat(l,","))
 end
 local all={}
 for _,s in ipairs(items.STATS) do
  local l={}
  for c=0,gm:GetCharacterCount()-1 do
   local ok,v=pcall(function() return gm:GetCharacterStat(c,s[2],false) end)
   if not ok or type(v)~="number" then items.STATS={};log("GetCharacterStat "..tostring(v));return end
   table.insert(l,tostring(v))
  end
  table.insert(all,'"'..s[1]..'":['..table.concat(l,",")..']')
 end
 if #all>0 then log("stats "..when.." {"..table.concat(all,",").."}") end
end
-- One use per call. True while it is busy, so the wagon waits.
function items.use(gm)
 if not expect.use then return false end
 if expect.itemreload and not items.loaded then items.loaded=true;log("loaded bag "..items.bag(gm)) end
 if not items.todo then
  items.todo={}
  for day,key,who in expect.use:gmatch("(%d+):([%w_]+):(%d)") do table.insert(items.todo,{day=tonumber(day),key=key,who=tonumber(who)}) end
  items.describe()
 end
 if items.busy then
  items.busy.age=items.busy.age+1
  if items.busy.age==5 and render then placeShot(gm,"use "..items.busy.key) end
  if items.busy.age==20 then log("used "..items.busy.key.." bag "..items.bag(gm));items.stats(gm,"after");items.busy=nil end
  return items.busy~=nil
 end
 local x=items.todo[1]
 if not x or gm:GetDaysTotal()<x.day or gm:HasPendingEvents() then return false end
 table.remove(items.todo,1)
 for i,o in ipairs(gm:GetInventoryItems()) do
  local it=o:get()
  if items.name(it.Item,gm)==x.key then
   log("using "..x.key.." day "..gm:GetDaysTotal().." for "..x.who.." bag "..items.bag(gm))
   items.stats(gm,"before")
   local can={}
   for c=0,gm:GetCharacterCount()-1 do local ok,v=pcall(function() return gm:GetCanCharacterUseItem(it.Item,c,{}) end);table.insert(can,tostring(v)) end
   log("can use "..table.concat(can,","))
   local ok,e=pcall(function() gm:UseItemID(it.Item,math.max(0,x.who-1)) end)
   log("UseItemID "..tostring(ok).." "..tostring(e))
   items.busy={key=x.key,age=0}
   return true
  end
 end
 fail("nothing to use: "..x.key.." is not in the bag");return true
end

local travelLog={}
-- expect widgets=1: log which top-level widgets are on screen each time that changes.
local shownWidgets=""
function widgetLog(state)
 local seen={}
 for _,w in ipairs(FindAllOf("UserWidget") or {}) do
  pcall(function() if w:IsValid() and w:IsInViewport() then seen[w:GetClass():GetFName():ToString()..(w:IsVisible() and "" or "(hidden)")]=true end end)
 end
 local l={};for c in pairs(seen) do table.insert(l,c) end;table.sort(l)
 local t=table.concat(l,",")
 if t~=shownWidgets then shownWidgets=t;log("widgets "..n.." state="..state.." "..t) end
end
local handleOverflow=inventoryRecovery(log,fail,function() end,function(g,stuck) return items.care(g,stuck) end)
local function drive(gm)
 local state=gm:GetGameState()
 if (state==4 or state==6) and mode=="story" and items.use(gm) then return end
 if render and handleOverflow(gm,n) then
  gameClock(gm,1.0,"inventory")
  return
 end
 if state==6 and n%20==0 and mode=="story" and items.care(gm,false) then return end
 -- A day with a scene has only some six ticks on the road.
 if state==6 and n%3==0 and mode=="story" and items.nurse(gm) then return end
 if expect.widgets then widgetLog(state) end
 local loc=locName(gm)
 if current.complete and not travelLog.finished then
  -- Arriving at the final town finishes the scenario: the run leaves the save and the profile
  -- records the completed journey. The last road taken is logged so the arrival can be checked.
  -- The save is empty after a lost journey too (everybody dead), in the same state 11. Only the profile tells.
  if mode=="story" and not saved:find('"ScenarioTypesComplete": %[[^%]]*'..expect.scenario) then
   local d="?";pcall(function() d=gm:GetDaysTotal() end)
   if render then placeShot(gm,"the end of a lost journey") end
   fail("the journey was lost on day "..d.." on "..tostring(travelLog.road)..", before "..expect.finish..": everybody died, or the game's winter came (November 16)");return
  end
  log("reached finish via "..tostring(travelLog.road).." state="..state);travelLog.finished=n;return
 end
 if travelLog.finished then return end
 if travelLog.anim then
  -- Let the wagon finish its map animation (the game pauses the departure while it plays).
  local a=travelLog.anim
  a.ticks=a.ticks+1
  if render and a.ticks==12 then
   for _,other in ipairs(FindAllOf("WBP_Map_CurrentPosition_C") or {}) do
    if other:IsValid() and other:GetAddress()~=a.map.CurrentPosition:GetAddress() then other:SetVisibility(1) end
   end
   a.map.CurrentPosition:SetVisibility(4)
  end
  if render and a.ticks==16 then
   local pc=GS:GetPlayerController(gm,0)
   StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString("Shot ShowUI"),pc)
   log("requested frame "..travelLog.road.." "..a.map:GetClass():GetFName():ToString())
  end
  local cp=a.map.CurrentPosition
  local p="?"
  pcall(function() local v=cp.Slot:GetPosition();local t=cp.RenderTransform.Translation;p=string.format("%.0f,%.0f",v.X+t.X,v.Y+t.Y) end)
  if p==a.last then a.still=a.still+1 else a.still=0;table.insert(a.path,p) end
  a.last=p
  -- The game may pause before the wagon leaves (e.g. at a leg boundary): sample for 80 ticks from
  -- the first movement, and give up after 400 ticks without any.
  if #a.path==2 and not a.moved then a.moved=a.ticks end
  if (a.moved and (a.still>=4 or a.ticks-a.moved>=80)) or a.ticks>=400 then
   log("wagon path "..travelLog.road.." "..table.concat(a.path," "))
   if render then pcall(function() a.map:RemoveFromParent() end) end
   travelLog.anim=nil
  end
  return
 end
 if state==9 and lastState~=9 then story.visit=(story.visit or 0)+1 end
 if expect.scenery then
  -- Polled, not hooked: a RegisterHook callback can run in the middle of another call and break log().
  local pm="none";pcall(function() local m=FindFirstOf("WBP_Pause_Menu_C");if valid(m) then pm=m:IsVisible() and "open" or "closed" end end)
  if pm~=travelLog.pauseMenu then log("road screen (pause menu) "..pm.." at tick "..n.." state "..state);travelLog.pauseMenu=pm end
  local ts=transitionState()
  if ts~=travelLog.transition then log("transition "..ts.." from tick "..n.." state "..state);travelLog.transition=ts end
  local w=worldDrawn(gm)
  if w~=travelLog.world then log("world drawn "..w.." from tick "..n.." state "..state);travelLog.world=w end
 end
 if state~=lastState or loc~=lastLoc then
  log(string.format("%d state=%d loc=%s leg=%s miles=%d money=%d chars=%d end=%s",n,state,loc,legName(gm),gm:GetMilesTraveled(),gm:GetMoneyAmount(),gm:GetCharacterCount(),endLeg(gm)))
  lastState,lastLoc=state,loc
 end
 -- Play phase, no fixed party: the game's party selection (travel game state 1), driven through its
 -- screens like a player (partyDrive). The API below only if the screen never comes up.
 if state==1 and mode=="play" and (expect.party or "")=="" and not travelLog.party then
  travelLog.partyTicks=(travelLog.partyTicks or 0)+1
  if travelLog.partyTicks%15==0 then partyDrive(gm) end
  if travelLog.partyTicks<(ui.party and 900 or 300) then return end
  log(ui.party and "party selection did not finish; party made through the API" or "party selection screen not shown; party made through the API")
 end
 if state==1 and not travelLog.party then
  travelLog.party=true
  if gm:GetCharacterCount()<4 then for _,o in ipairs(gm:GetRandomCharacters(4-gm:GetCharacterCount())) do gm:AddCharacter(o:get()) end end
  gm:CharacterSetupComplete()
 elseif state==2 and travelLog.shop and items.visit then items.restock(gm)
 elseif state==2 and not travelLog.shop then
  -- The shop screen stops the world being drawn at the end of its opening animation (about 12 ticks) and
  -- starts it again when it closes. Checking out during that animation leaves the world undrawn and the
  -- road screen never opens, so wait until the shop is really open. A player cannot be faster.
  if mode=="story" then
   travelLog.shopWait=(travelLog.shopWait or 0)+1
   if worldDrawn(gm)=="false" then travelLog.shopOpen=(travelLog.shopOpen or 0)+1 end
   if (travelLog.shopOpen or 0)<6 and travelLog.shopWait<80 then return end
   log("shop "..(travelLog.shopOpen and "open" or "never opened").." after "..travelLog.shopWait.." ticks")
  end
  travelLog.shop=true
  log("shop goods "..#gm:GetShopItems().." kits "..#gm:GetShopStarterKits().." wagons "..#gm:GetShopWagons())
 if not expect.buy then items.shop(gm);gm:ShopCheckout() end
 elseif state==2 and expect.buy and not travelLog.paid then
  travelLog.cartWait=(travelLog.cartWait or 0)+1
  local t=travelLog.cartWait
  if t==1 then items.press("WBP_Shop_Menu_C","AllFilterButton",35) end
  if t==10 and render then placeShot(gm,"shop") end
  if t==14 then items.shop(gm) end
  if done then return end
  -- expect press=Button:event:handler,...: more clicks in the shop before paying, for its picture.
  if expect.press and t>=18 and t<=26 and t%4==2 then
   local k=0
   for b,e,h in expect.press:gmatch("(%w+):(%d+):?(%w*)") do
    if t==18+4*k then items.press("WBP_Shop_Menu_C",b,e,h~="" and h or nil) end
    k=k+1
   end
  end
  if t==30 and render then placeShot(gm,"cart") end
  if t<36 then return end
  travelLog.paid=true
  gm:ShopCheckout()
  if expect.buy then log("paid, money "..gm:GetMoneyAmount().." bag "..items.bag(gm)) end
  if expect.shoponly then log("story done");log("end");done=true end
 elseif state==3 then gm:SetSimEnabled(true)
 elseif state==4 then
  if not visited[loc] then
   visited[loc]=true
   local opts={}
   for _,o in ipairs(gm:GetRouteOptions()) do local r=db:GetRoute(o:get(),gm);table.insert(opts,r.Name:ToString().."("..r.Distance..")") end
   if not expect.nomap then mapReport(gm,loc) end
   local leg=(current.mapLeg and current.mapLeg:find("ZZStudioLeg",1,true)) and current.mapLeg or legName(gm)
   log("at "..loc.." leg="..leg.." options "..table.concat(opts,","))
   -- START JOURNEY plays an arrival into the first town, which adds real-time miles to the
   -- profile's lifetime TotalMilesTraveled; the run itself is checked in the first game save.
   if mode=="play" then playWait=0;return end
   if mode=="travel" and loc==expect.savetown then travelLog.wantSave=true end
  end
  if loc==expect.finish and not travelLog.finished then
   log("reached finish "..loc);travelLog.finished=n;return
  end
  if travelLog.finished then return end
  if travelLog.wantSave then
   if saved and saved:find(expect.scenario,1,true) and saved:find('"Location": "'..expect.savekey..'"',1,true) then
    local f=assert(io.open(base..".save","wb"));f:write(saved);f:close()
    log("campaign saved");log("end");done=true
   end
   return
  end
  -- Story phase: stay until the town has settled. Arriving can play a paper transition (it starts about 16
  -- ticks later; states 1-4, then 9 = resting in town; 10 = none; leaving plays 5 and ends at 10). Leaving in
  -- the middle of it leaves the paper over the road, with the travel screen and every page after it hidden.
  if mode=="story" then
   gameClock(gm,1.0,"town")
   -- The end of a leg opens "<leg> COMPLETED!" (WBP_Leg_Complete_Menu) and waits for its Continue button.
   -- Leaving town behind it left the next event waiting for ever (docs/FINDINGS.md, open question 3).
   local done;pcall(function() for _,m in ipairs(FindAllOf("WBP_Leg_Complete_Menu_C") or {}) do if m:IsValid() and m:IsInViewport() and m:IsVisible() then done=m end end end)
   if done then
    travelLog.legDone=(travelLog.legDone or 0)+1
    if travelLog.legDone%30==20 then
     local ok,e=pcall(function() done:BndEvt__ContinueButton_1_K2Node_ComponentBoundEvent_1_OnClicked__DelegateSignature(done.ContinueButton) end)
     log("leg completed screen at "..loc..", pressed Continue "..tostring(ok)..(ok and "" or " "..tostring(e)))
    end
    if travelLog.legDone<200 then return end
   end
   travelLog.townWait=(travelLog.townWait or 0)+1
   local ts=transitionState()
   travelLog.townStill=(ts=="9" or ts=="10" or ts=="none") and (travelLog.townStill or 0)+1 or 0
   if (travelLog.townStill<8 or travelLog.townWait<30) and travelLog.townWait<240 then return end
   -- expect places=1: a frame of the town once the camera has come to rest.
   if (expect.places or expect.tour) and render and travelLog.townShot~=loc then
    travelLog.townPose=(travelLog.townPose or 0)+1
    if travelLog.townPose==20 then placeShot(gm,"town "..loc) end
    if travelLog.townPose<24 then return end
    travelLog.townShot=loc;travelLog.townPose=0
   end
   if items.visit then items.visit=nil elseif items.enter(gm,loc) then return end
   log("town "..loc.." settled after "..travelLog.townWait.." ticks, transition "..ts)
   travelLog.townWait=0;travelLog.townStill=0
  end
  -- expect places=1 keeps events on, or the town's leaving page would never come.
  gm:SetEventsAllowed(expect.places~=nil);gm:SetTravelEventsAllowed(false);placeRoad=nil
  travelLog.roadShot=nil;travelLog.chosen=false;travelLog.walk=0;travelLog.out=0;travelLog.settle=0;travelLog.walked=false;gm:SetDepartLocation()
 elseif state==5 and not travelLog.chosen then
  travelLog.chosen=true
  local opts=gm:GetRouteOptions()
  local pick=nil
  for _,o in ipairs(opts) do local r=db:GetRoute(o:get(),gm);if r.Distance<9999 and (not pick or r.Name:ToString()==expect.prefer) then pick=o:get();travelLog.road=r.Name:ToString();travelLog.roadLength=r.Distance;travelLog.roadFrom=gm:GetMilesTraveled() end end
  if not pick then fail("no road out of "..loc);return end
  log("select "..travelLog.road)
  -- Choose the road the way a player does: click its destination pin on the native leg map, which
  -- plays the wagon animation (curved roads use the patched WBP_Map_Base_Layout).
  -- expect nomap=1: no map at all (gm:SetRoute), to tell the probe's map handling from the game's.
  local map=not expect.nomap and mapReport(gm,"depart "..loc) or nil
  local node=nil
  if map then map.Locations:ForEach(function(i,el) local nd=el:get(); local ok,r=pcall(function() return db:GetRoute(nd.RouteID,gm) end); if ok and nd.OptionButton:GetVisibility()==0 and r.Name:ToString()==travelLog.road then node=nd end end) end
  if node then
   map:SetRouteSelected(node.RouteID)
   travelLog.anim={map=map,ticks=0,still=0,path={}}
   log("map pin selected "..travelLog.road)
  else
   log("map pin missing, using SetRoute");gm:SetRoute(pick)
  end
  local wp=gm:GetWaypointOptions();if #wp>0 then gm:SetWaypoint(wp[1]:get()) end
 elseif state==5 then local walk=townWalk(); if walk then
   -- expect walk=1: the party walks out of town by itself, as for a player, instead of skipping it.
   travelLog.walk=(travelLog.walk or 0)+1
   if expect.walk and travelLog.walk<200 then
    if travelLog.walk%40==1 then
     local d="?";pcall(function() local o={};local r=walk:GetPartyDistance(o);d=tostring(o.Distance or r) end)
     log(string.format("walking out of %s tick %d party at %s of %s",loc,travelLog.walk,d,tostring(walk.DistanceToUnpause)))
     if travelLog.walk==1 then widgetLog(state) end
    end
    return
   end
   if expect.walk then log("walk out of "..loc.." skipped after "..travelLog.walk.." ticks") end
   if mode=="story" and not travelLog.walked then travelLog.walked=true;log("walk out of "..loc.." after "..(travelLog.settle or 0).." ticks") end
   walk.DistanceToUnpause=-1.0;walk:Update()
  elseif mode=="story" and (travelLog.settle or 0)<tonumber(expect.settle or "400") then
   -- Let the game go on by itself. Without a party that walks out it takes about 270 ticks (40 s), with one pause of
   -- the simulation open all that time. Starting the simulation by hand meanwhile looks as if it worked, but that
   -- pause stays: the next time any other pause opens or closes, the game counts again and stops the simulation,
   -- often behind a scene's page, which then takes no choice (docs/FINDINGS.md, "The lab's loop").
   travelLog.settle=(travelLog.settle or 0)+1
  else if mode=="story" then log("departure from "..loc.." forced") end;gm:SetSimEnabled(true) end
 elseif state==9 and mode=="story" then storyEvent(gm)
 elseif state==9 then gm:SetEventContinue();if n%4==0 then gm:EndEvent() end
 elseif state==8 then local wp=gm:GetWaypointOptions();if #wp>0 then gm:SetWaypoint(wp[1]:get()) end
 elseif state==6 and mode=="story" and story.handsOff and n<story.handsOff then
  -- The worn wagon's event gives travel back (state 6) while its 20 real seconds are still running. Touch
  -- nothing until they are over or the wagon moves on by itself.
  if gm:GetMilesTraveled()>(story.handsMiles or 0)+1 then log("wagon moves again, "..(story.handsOff-n).." ticks early");story.handsOff=nil end
 elseif state==6 then
  if story.handsOff then story.handsOff=nil;log("hands off time over at "..gm:GetMilesTraveled().." miles") end
  if mode=="story" and travelLog.settle and travelLog.settle>0 then log("the game went on by itself after "..travelLog.settle.." ticks");travelLog.settle=nil end
  -- Story phase: events on, so the morning event runs; random travel events stay off (a breakdown
  -- would stop the wagon, and they are not part of the story).
  gm:SetEventsAllowed(mode=="story" and not expect.tour);gm:SetTravelEventsAllowed(false)
  if placeRoad then travelLog.road,travelLog.roadLength,travelLog.roadFrom=placeRoad[1],placeRoad[2],placeRoad[3];placeRoad=nil end
  if not travelLog.noBreakdowns then travelLog.noBreakdowns=true;log("breakdowns off "..tostring(pcall(function() gm:SetBreakdownsAllowed(false) end))) end
  -- Normal speed into the save town (expect saveroads=): at 10x a fast tick can skip the arrival step,
  -- which is where the game saves.
  local slow=mode=="travel" and expect.saveroads and travelLog.road and (","..expect.saveroads..","):find(","..travelLog.road..",",1,true)
  -- Story phase: expect slowstart=N keeps normal speed for the first N ticks out of a town. (The speed was
  -- once suspected of leaving pages undrawn; it is not the cause, see docs/FINDINGS.md.)
  travelLog.out=(travelLog.out or 0)+1
  if mode=="story" and travelLog.out<=tonumber(expect.slowstart or "0") then slow=true end
  -- Frames of places need the game's own speed all the way: at 10x the wagon arrives in the books while the
  -- picture still shows the town before (seen 2026-12-22). The road's frame is taken halfway.
  if (expect.places or expect.tour) and render then
   slow=true
   local part=(gm:GetMilesTraveled()-(travelLog.roadFrom or 0))/math.max(1,travelLog.roadLength or 1)
   -- expect clock=N runs the whole game N times as fast between frames, so the picture and the miles stay in
   -- step (SetSimTravelScale speeds up the miles only). Back to normal well before each frame.
   local fast=tonumber(expect.clock or "1")
   if fast>1 then
    local near=false
    for at in (expect.roadshots or "0.8"):gmatch("[%d%.]+") do local d=tonumber(at)-part;if d>-0.02 and d<0.06 then near=true end end
    gameClock(gm,near and 1.0 or fast,string.format("%.0f miles",part*(travelLog.roadLength or 0)))
   end
   -- expect roadshots=0.25,0.5,...: where along the road (default: once, at 0.8).
   local k=0
   for at in (expect.roadshots or "0.8"):gmatch("[%d%.]+") do
    k=k+1
    if part>=tonumber(at) and (travelLog.roadShot or 0)<k then
     travelLog.roadShot=k;log(string.format("%s: %.0f miles in, %d ticks",tostring(travelLog.road),part*(travelLog.roadLength or 0),travelLog.out));placeShot(gm,"road "..tostring(travelLog.road).." "..at)
     break
    end
   end
   -- The arrival event brings the town into the picture. A tour has events only for that, so no morning pages.
   local last=0;for at in (expect.roadshots or "0.8"):gmatch("[%d%.]+") do last=tonumber(at) end
   if expect.tour and part>=last+0.03 then gm:SetEventsAllowed(true) end
  end
  gm:SetSimTravelScale(slow and 1 or tonumber(expect.speed or "10"))
  -- With travel events on (story phase) an event model can hold the wagon on the road.
  if mode=="story" then
   -- (not for frames of places: the approach to the town is part of the picture)
   if not (expect.places or expect.tour) then pcall(function() if gm:IsEventPaused() then gm:SetEventModelTravelProgress(1.0);gm:ResumeEvent() end end) end
   if n%20==0 then gm:SetSimEnabled(true) end
   -- Cargo has to be placed before the map can advance. Leave the event itself alone.
   local miles=gm:GetMilesTraveled()
   if miles~=story.stallMiles then
    if (story.stall or 0)>60 then log("the wagon moves again at "..miles.." miles after "..story.stall.." ticks"..(story.stall>90 and ", resumed" or "")) end
    story.stallMiles=miles;story.stall=0
   else story.stall=(story.stall or 0)+1 end
   -- Frames of places leave a paused event alone (above), so one that is still paused here is never resumed.
   if story.stall==90 then pcall(function() if gm:IsEventPaused() then log("resuming the paused event");gm:SetEventModelTravelProgress(1.0);gm:ResumeEvent() end end) end
   if not render and story.stall>=12 and story.stall%4==0 then repack(gm) end
   if story.stall==60 or story.stall==260 then
    local info={}
    for _,f in ipairs({"IsEventPaused","GetEventVisualState","GetEventsAllowed","GetTravelEventsAllowed","IsSimEnabled","GetSimTravelScale","GetSimTravelSpeedMPH","GetBreakDownState","GetBreakdownsAllowed","GetWagonDamagePercent","GetOxenCount","GetOxenExhaustedCount","HasPendingEvents","GetPace"}) do local ok,v=pcall(function() return gm[f](gm) end);table.insert(info,f.."="..(ok and tostring(v) or "?")) end
    pcall(function() table.insert(info,"title="..gm:GetEventTitle():ToString()) end)
    log("paused="..tostring(GS:IsGamePaused(gm)).." progress="..tostring(gm:GetRouteProgress()))
    log("stalled at "..miles.." miles: "..table.concat(info," "))

   end
   if story.stall==400 then
    fail("the wagon stands still at "..miles.." miles after the game's own event, run again")
   end
  end
 end
end

local function travelReport(gm)
 local names={}
 for i=0,gm:GetCharacterCount()-1 do pcall(function() table.insert(names,gm:GetCharacterData(i).Name:ToString()) end) end
 log("party "..table.concat(names,","))
end

-- expect loadsave=1: the story phase goes on from campaign-report.txt.save instead of starting anew.
if mode=="reload" or (mode=="story" and expect.loadsave) then
 RegisterBeginPlayPreHook(function(ctx)
  local obj=ctx:get()
  if obj:GetFullName():find("^BP_Travel_GameMode_C ") then
   local data=readFile(base..(expect.cargoreload and ".cargo-save" or expect.familyreload and ".family-save" or expect.itemreload and ".items-save" or ".save"))
   parseSave(data)
   local function feed() obj:SetLoadGameString(FString(data));log("fed "..#data.." at "..current.loc.." "..current.leg) end
   -- Only while starting: the game asks again later, and must then get its own newest save, not this old one.
   RegisterHook("/Game/Blueprints/Core/BP_Travel_GameMode.BP_Travel_GameMode_C:RequestLoadGameString",function() if launched then return end;log("bp request");feed() end)
   feed()
  end
 end)
end

local function scan()
 if done then return end
 local gm=h.GetGameModeBase()
 if not gm or not gm:IsValid() then return end
 n=n+1
 local gname=gm:GetFullName()
 if gname~=lastMode then log(n.." mode "..gname);lastMode=gname end
 db=db or StaticFindObject("/Script/TOTSimulation.Default__DatabaseAccess")
 local travel=gm:GetFullName():find("BP_Travel",1,true)~=nil
 if not travel then
  if n==5 then
   local gi=gameInstance(gm)
   log("game instance "..gi:GetFullName())
   if mode=="menu" or mode=="play" then GS:OpenLevel(gm,FName("/Game/Maps/L_Main"),true,FString(""));return
   elseif mode~="stock" and not expect.storystock then
    local scn,count=findScenario(gi,gm)
    if not scn then fail("campaign scenario not in GetDBScenarios ("..count..")");return end
    gi:SetLaunchScenario(scn,false,0,gm)
    log("launch set")
   end
   if mode~="menu" and mode~="play" then GS:OpenLevel(gm,FName("/Game/Maps/L_World"),true,FString("")) end
  elseif (mode=="menu" or mode=="play") and n>5 and gname:find("L_Main",1,true) and ui.step~="launch" then
   menuAt=menuAt or n
   if n==menuAt+10 then menuProbe(gm,gameInstance(gm)) end
   if n>menuAt+10 then menuDrive(gm) end
   if n>menuAt+400 then fail("menu flow stalled at step "..ui.step) end
  end
  if mode=="play" and ui.step=="launch" then
   ui.launchTicks=(ui.launchTicks or 0)+1
   if ui.launchTicks%20==1 then
    local seen={}
    for _,w in ipairs(FindAllOf("UserWidget") or {}) do if w:IsValid() and w:IsVisible() then local c=w:GetClass():GetFName():ToString();if c:find("Popup",1,true) or c:find("Menu",1,true) then seen[c]=true end end end
    local l={};for c in pairs(seen) do table.insert(l,c) end;table.sort(l)
    log("after play "..ui.launchTicks.." "..gname:match("[^.]+$").." widgets "..table.concat(l,","))
   end
   if ui.launchTicks>(ui.party and 1200 or 300) then fail("START JOURNEY did not reach travel") end
  end
  return
 end
 if not launched then
  if mode=="play" then log("travel reached from START JOURNEY") end
  launched=n
  for _,f in ipairs({"GetLocation","GetLocationVisuals","GetCurrentLeg","IsCurrentLocationEndOfLeg","GetScenario","GetLegData","GetDateTime","GetCharacterData","GetInfoForCurrentLeg","GetDisplayPageData"}) do params("/Script/TOTSimulation.OTGameMode:"..f) end
  -- expect describe=Name,...: what these functions of the game take.
  for f in (expect.describe or ""):gmatch("[%w_]+") do params("/Script/TOTSimulation.OTGameMode:"..f) end
  log("travel launched")
  hookSave(gm)
  if expect.vitals then items.vitals(gm,"start") end
  -- The game can load its save again in the middle of a journey: when, and with what.
  for _,f in ipairs({"RequestLoadGameString","GameLoadComplete","ReceiveBeginPlay"}) do
   pcall(function() RegisterHook("/Game/Blueprints/Core/BP_Travel_GameMode.BP_Travel_GameMode_C:"..f,function()
    local s={};for _,q in ipairs({"IsSimEnabled","IsEventPaused","HasPendingEvents"}) do pcall(function() table.insert(s,q.."="..tostring(gm[q](gm))) end) end
    log("game calls "..f.." at "..(os.time()-began).." s "..table.concat(s," "))
   end) end)
  end
  if mode=="story" then
   -- Which day changes and queued events the game runs (the morning event is Globals.StartDayEvent).
   local cls=gm:GetClass():GetFullName():match("^[^ ]+ (.+)$")
   for _,f in ipairs({"DayChangeStart","DayChangeEnd"}) do
    for _,owner in ipairs({cls,"/Script/TOTSimulation.OTGameMode"}) do
     local ok,e=pcall(function() RegisterHook(owner..":"..f,function() local d="?";pcall(function() d=gm:GetDaysTotal() end);log("hook "..f.." day "..d);if expect.vitals then items.vitals(gm,f) end end) end)
     log("hooked "..owner..":"..f.." "..tostring(ok))
    end
   end
   pcall(function() RegisterHook("/Script/TOTSimulation.OTGameMode:QueueEventFromString",function(self,s) log("queued event "..tostring(s:get():ToString())) end) end)
   if expect.functions then
    local names={}
    pcall(function() StaticFindObject("/Script/TOTSimulation.OTGameMode"):ForEachFunction(function(f) local s=f:GetFName():ToString();if s:find("Event",1,true) or s:find("Dialog",1,true) or s:find("Bubble",1,true) or s:find("Sim",1,true) or s:find("Wagon",1,true) then table.insert(names,s) end end) end)
    table.sort(names);log("functions "..table.concat(names," "))

   end
   pcall(function() local t=gm:CheatGetDisabledEventTriggers();log("disabled event triggers "..#t) end)
  end
  gm:SetSimEnabled(true)
 end
 if n==launched+2 then travelReport(gm);story.startMiles=gm:GetMilesTraveled();log("travel start money="..gm:GetMoneyAmount().." miles="..gm:GetMilesTraveled()) end
 if n==launched+3 then gm:SetSimTravelScale(10) end
 if mode=="stock" then
  if n==launched+4 then
   local opts={}
   for _,o in ipairs(gm:GetRouteOptions()) do local r=db:GetRoute(o:get(),gm);table.insert(opts,r.Name:ToString().."("..r.Distance..")") end
   log("stock start "..locName(gm).." leg="..legName(gm).." money="..gm:GetMoneyAmount().." options "..table.concat(opts,","))
   mapReport(gm,"stock")
   -- Its first shop comes after the party is chosen.
   if gm:GetGameState()==1 then
    if gm:GetCharacterCount()<4 then for _,o in ipairs(gm:GetRandomCharacters(4-gm:GetCharacterCount())) do gm:AddCharacter(o:get()) end end
    gm:CharacterSetupComplete()
   end
  end
  if n>launched+4 and (#gm:GetShopItems()>0 or n>launched+80) then
   local l={};for _,o in ipairs(gm:GetShopItems()) do table.insert(l,items.name(o:get().Item,gm)) end
   log("stock shop "..#l.." "..table.concat(l,","))
   log("stock checked");log("end");done=true
  end
  return
 end
 if playWait then
  -- The run's own progress (OTGameMode), not GetMilesTraveled: that is the profile's lifetime total.
  local p,r=-1,-1
  pcall(function() p=gm:GetScenarioTravelProgress() end);pcall(function() r=gm:GetRouteProgress() end)
  log(string.format("play run progress=%g route=%g lifetime miles=%d",p,r,gm:GetMilesTraveled()))
  if ui.party then
   local names={}
   for i=0,gm:GetCharacterCount()-1 do table.insert(names,partyMember(gm,i)) end
   log("party made in game "..#names.." "..table.concat(names,",").." money="..gm:GetMoneyAmount())
  end
  log("play journey started");log("end");done=true
  return
 end
 if n>launched+3 then drive(gm) end
 if mode=="story" and expect.storystock and not travelLog.finished then
  local day,want,took=gm:GetDaysTotal(),0,story.scenes or 0
  for _ in pairs(storyTitles) do want=want+1 end
  if took>=want and not story.lastDay then story.lastDay=day end
  if (story.lastDay and day>=story.lastDay+2) or day>=tonumber(expect.storydays or "12") then
   log("story over on day "..day.." after "..(gm:GetMilesTraveled()-(story.startMiles or 0)).." miles, last scene day "..tostring(story.lastDay));travelLog.finished=n
  end
 end
 if travelLog.finished and n>travelLog.finished+8 then
  local last=readFile(base..".lastsave") or ""
  log("final state "..gm:GetGameState().." complete="..tostring(last:find('"ScenarioTypesComplete": %[[^%]]*'..expect.scenario)~=nil).." runs="..(last:match('"TrailRun": (%b{})') or "?"):gsub("%s",""))
  if mode=="story" then log("story pages "..story.count);log("story done") else log("campaign finished") end
  log("end");done=true
 end
end
-- One scan every 150 ms, on the game's own thread. LoopAsync runs its function on a second thread, which shares this
-- script's memory with the game thread: that crashed the game once (docs/FINDINGS.md), and after a pause all the
-- scans that had piled up ran in one frame.
local lastScan=os.time()
local function tick()
 local still=os.time()-lastScan;lastScan=os.time()
 if still>=3 then log("game stood still for "..still.." s, "..(os.time()-began).." s after the start") end
 pcall(showAgain)
 local ok,e=pcall(scan);if not ok then log("error "..tostring(e));log("end");done=true end
end
if LoopInGameThreadWithDelay then LoopInGameThreadWithDelay(150,tick) else LoopAsync(150,function() ExecuteInGameThread(tick) end) end
