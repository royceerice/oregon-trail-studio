local dir=os.getenv('OT_REPLAY')
if not dir then return end
local h=require("UEHelpers")
local GS=StaticFindObject("/Script/Engine.Default__GameplayStatics")
local ticks,done,first,last=0,false,nil,nil
local function write(name,s,mode)
 local f=assert(io.open(dir.."/"..name,mode or "wb"));f:write(s);f:close()
end
local function log(s) write('report.txt',ticks.." "..s.."\n","ab") end
local function finish(s) done=true;write('report.txt',s.."\nend\n","ab") end
local expect={}
local spec=io.open(dir.."/campaign.txt","r")
if spec then for line in spec:lines() do local k,v=line:match("^([%w_]+)=(.*)");if k then expect[k]=v end end;spec:close() end
local f=io.open(dir.."/input.save","rb")
local data=f and f:read("*a")
if f then f:close() end
local db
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
 if not nth and hits>1 then error("ambiguous campaign fingerprint") end
 return found,count
end
RegisterBeginPlayPreHook(function(ctx)
 local obj=ctx:get()
 if obj:GetFullName():find("^BP_Travel_GameMode_C ") then
  local function feed() if not data or first then return end;obj:SetLoadGameString(FString(data));log("loaded") end
  RegisterHook("/Game/Blueprints/Core/BP_Travel_GameMode.BP_Travel_GameMode_C:RequestLoadGameString",feed)
  feed()
  RegisterHook("/Game/Blueprints/Core/BP_Travel_GameMode.BP_Travel_GameMode_C:GameSave",function(_,d)
   write("saves.txt",d:get():ToString():gsub("[\r\n]","").."\n","ab");log("saved")
  end)
 end
end)
local function shot(g)
 StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(g,FString("Shot ShowUI"),GS:GetPlayerController(g,0))
 log("frame")
end
local function visible(cl)
 for _,w in ipairs(FindAllOf(cl) or {}) do
  if w:IsValid() and w:IsVisible() then return w end
 end
end
local speed=tonumber(os.getenv("OT_SPEED"))
-- Accelerate animations between pages. Never synthesize a continue to clear a wait.
local clock=tonumber(os.getenv("OT_CLOCK")) or 1
local rate=1
local function tempo(g,desired)
 if desired~=rate then GS:SetGlobalTimeDilation(g,desired);rate=desired end
end
local observe=os.getenv("OT_OBSERVE")=="1"
local allowPack=os.getenv("OT_REPACK")=="1"
local target=tonumber(os.getenv("OT_MILES"))
local previous,ready,acted=nil,0,nil
local function settle(g,key)
 tempo(g,1)
 if previous~=key then previous=key;ready=0 end
 ready=ready+1
 if ready==13 then log(key);shot(g) end
 if ready==16 and not observe then return true end
 if ready==110 then shot(g) end
 if ready>260 then finish("FAIL unchanged page "..key) end
end
local inventory=inventoryRecovery(log,function(msg) finish("FAIL "..msg) end,shot)
local triedBait=false
local function event(g)
 local title=g:GetEventTitle():ToString()
 local m=visible("WBP_Events_Options_Menu_C")
 if m then
  local options={}
  for i=1,6 do
   local b=m["OptionButton"..i]
   if b and b:IsValid() and b:IsVisible() and b:GetIsEnabled() then
    local label=b.OptionText:GetText():ToString()
    if #label>0 and not label:find("Lorem ipsum") then table.insert(options,{i=i,label=label,widget=b}) end
   end
  end
  if #options>0 then
   local pick=options[1]
   for _,opt in ipairs(options) do
    if opt.label~="Miss" then pick=opt;break end
   end
   for _,b in ipairs(options) do if (triedBait and title:lower()=="fishing hole" and (b.label=="Leave" or b.label=="Back")) or b.label=="Stabilize the wagon" or b.label=="Hit the trail" or b.label=="Inspect the berries" then pick=b end end
   if settle(g,"options "..title.." / "..pick.label) then
    log("selected "..pick.i.." "..pick.label);if pick.label:find("Craft some") then triedBait=true end
    m:SelectOption(pick.widget)
   end
   return
  end
 end
 local d=visible("WBP_Events_Dialog_Menu_C")
 if d then
  local b=d.NextButton
  if b:IsValid() and b:IsVisible() and b:GetIsEnabled() then
   if settle(g,"dialog "..title.." / "..b.LabelBox:GetText():ToString()) then
    d:BndEvt__NextButton_K2Node_ComponentBoundEvent_0_OnClicked__DelegateSignature(b)
    log("continue");previous=nil
   end
   return
  end
 end
 previous=nil
end
local lastState,stateAge,lastMotion,idle=0,0,nil,0
local chosenRoad=nil
local function choosePin(g)
 local menu=visible("WBP_Map_Menu_C")
 if not menu then return end
 local map=menu.CurrentMap
 if not map or not map:IsValid() then return end
 local options={}
 for _,o in ipairs(g:GetRouteOptions()) do
  local r=db:GetRoute(o:get(),g)
  if r.Distance<9999 then table.insert(options,r.Name:ToString()) end
 end
 local pins={}
 map.Locations:ForEach(function(i,el)
  local node=el:get()
  if node.OptionButton:IsVisible() and node.OptionButton:GetIsEnabled() then
   pcall(function() pins[db:GetRoute(node.RouteID,g).Name:ToString()]=node end)
  end
 end)
 for _,road in ipairs(options) do
  if pins[road] then
   log("map pin "..road);shot(g);chosenRoad=road
   map:SetRouteSelected(pins[road].RouteID)
   return
  end
 end
end
local function campaign(g,state,miles)
 if state~=lastState then lastState=state;stateAge=0 else stateAge=stateAge+1 end
 if lastMotion~=miles then idle=0;lastMotion=miles else idle=idle+1 end
 if state==6 then chosenRoad=nil end
 if (state==5 or state==9) and not chosenRoad and stateAge>=10 and stateAge%5==0 then choosePin(g) end
 if stateAge==30 or idle==100 or idle==220 then
  log("watch state="..state.." miles="..miles.." inventory="..tostring(g:GetHasInventoryUnplaced()).." paused="..tostring(g:IsEventPaused()).." sim="..tostring(g:IsSimEnabled()).." title="..g:GetEventTitle():ToString())
  shot(g)
 end
 if state==2 and stateAge==48 then log("shop checkout");g:ShopCheckout()
 elseif state==4 then
  local m=visible("WBP_Leg_Complete_Menu_C")
  if m and not m:IsInViewport() then m=nil end
  if m and stateAge%20==15 then
   m:BndEvt__ContinueButton_1_K2Node_ComponentBoundEvent_1_OnClicked__DelegateSignature(m.ContinueButton)
   log("completed leg");stateAge=0
  elseif not m and stateAge==42 then
   local routes=g:GetRouteOptions()
   if #routes>0 then log("depart");g:SetDepartLocation() end
  end
 elseif state==8 and stateAge==8 then
  local w=g:GetWaypointOptions();if #w>0 then g:SetWaypoint(w[1]:get()) end
 end
end
local function scan()
 if done then return end
 local g=h.GetGameModeBase()
 if not g or not g:IsValid() then return end
 ticks=ticks+1
 if not g:GetFullName():find('BP_Travel') then
  if ticks==5 then
   if expect.scenario then
    db=StaticFindObject("/Script/TOTSimulation.Default__DatabaseAccess")
    local gi=gameInstance(g)
    local scn,count=findScenario(gi,g)
    if not scn then finish("FAIL scenario missing");return end
    gi:SetLaunchScenario(scn,false,0,g)
    log("launch "..expect.scenario)
   end
   GS:OpenLevel(g,FName("/Game/Maps/L_World"),true,FString("")) end
  return
 end
 if ticks<10 then return end
 local state=g:GetGameState()
 local miles=g:GetMilesTraveled()
 local day=g:GetDaysTotal()
 if not first then first=miles;g:SetSimEnabled(true) end
 local key=table.concat({state,miles,day,tostring(g:GetHasInventoryUnplaced()),tostring(g:HasPendingEvents()),tostring(g:IsSimEnabled())}," ")
 if key~=last then log("state miles day cargo pending enabled "..key);last=key end
 if ticks>=30 and state==6 and not g:GetHasInventoryUnplaced() and g:IsSimEnabled() then
  if g:GetSimTravelScale()~=speed then g:SetSimTravelScale(speed) end
 end
 if expect.scenario then campaign(g,state,miles);end
 if not observe and allowPack and inventory(g,ticks) then tempo(g,1);return end
 if g:GetHasInventoryUnplaced() then
  tempo(g,1)
  if visible("WBP_Inventory_AbandonResources_Popup_C") then
   settle(g,"Inventory overflow")
  elseif state==9 then
   -- Rocky Road displaces cargo before its Continue button opens the popup.
   acted=nil;event(g)
  end
  return
 end
 if ticks>30 and ((chosenRoad and state==5) or state==6 or (state==9 and not previous and not g:HasPendingEvents())) then tempo(g,clock) else tempo(g,1) end
 -- A final arrival has no subsequent travel tick. Require the named native
 -- arrival page and the mileage goal, never an empty run (also possible on death).
 if state==9 and expect.finish and miles>=first+target and
    g:GetEventTitle():ToString():upper()=="ARRIVING AT "..expect.finish:upper() then
  if stateAge==12 then log("arrival "..expect.finish);shot(g) end
  if stateAge>=16 then finish("PASS arrived at "..expect.finish.." at mile "..miles) end
  return
 end
 if state==9 then acted=nil;event(g);return end
 previous=nil
 if state==6 and g:IsSimEnabled() and not g:HasPendingEvents() and miles>=first+target then
  if not acted then shot(g);acted=ticks end
  if ticks>=acted+3 then finish("PASS advanced "..(miles-first).." miles") end
 end
end
LoopAsync(100,function() ExecuteInGameThread(function() local ok,e=pcall(scan);if not ok then finish("FAIL "..tostring(e)) end end) end)