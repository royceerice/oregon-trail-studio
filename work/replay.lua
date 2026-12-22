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
local f=assert(io.open(dir.."/input.save","rb"));local data=f:read("*a");f:close()
RegisterBeginPlayPreHook(function(ctx)
 local obj=ctx:get()
 if obj:GetFullName():find("^BP_Travel_GameMode_C ") then
  local function feed() if first then return end;obj:SetLoadGameString(FString(data));log("loaded") end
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
local previous,ready,acted,stage,packTick=nil,0,nil,nil,0
local function settle(g,key)
 tempo(g,1)
 if previous~=key then previous=key;ready=0 end
 ready=ready+1
 if ready==13 then log(key);shot(g) end
 if ready==16 and not observe then return true end
 if ready>110 then finish("FAIL unchanged page "..key) end
end
local function cargo(g)
 if stage=="grid" then
  local m=visible("WBP_Pause_Menu_C")
  if not m or ticks-packTick<15 then return end
  if not g:GetHasInventoryUnplaced() then
   if ticks-packTick>=8 then shot(g)
    m:GoBack({});stage="closed";log("closed inventory") end
   return
  end
  for i,o in ipairs(g:GetInventoryItems()) do
   local pos=o:get().Position
   if pos.X<0 or pos.Y<0 then
    for y=0,9 do for x=0,15 do
     local p={X=x,Y=y}
     if g:DoesInventoryFit(i-1,p,0) then
      g:MoveInventoryItem(i-1,p,0)
      log("moved "..i.." to "..x..","..y)
      packTick=ticks
      return
     end
    end end
   end
  end
  finish("FAIL no upright cargo space")
  return
 end
 local m=visible("WBP_Inventory_AbandonResources_Popup_C")
 if not m then return end
 local b=m.ReconsiderButton
 if b:IsVisible() and b:GetIsEnabled() and b.LabelBox:GetText():ToString()=="REPACK" and settle(g,"Inventory overflow") and allowPack then
  m:BndEvt__ConfirmButton_K2Node_ComponentBoundEvent_1_OnClicked__DelegateSignature(b)
  log("REPACK");stage="grid";packTick=ticks
 end
end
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
local function scan()
 if done then return end
 local g=h.GetGameModeBase()
 if not g or not g:IsValid() then return end
 ticks=ticks+1
 if not g:GetFullName():find('BP_Travel') then
  if ticks==5 then GS:OpenLevel(g,FName("/Game/Maps/L_World"),true,FString("")) end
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
 if g:GetHasInventoryUnplaced() or stage=="grid" then tempo(g,1);cargo(g);return end
 if ticks>30 and (state==6 or (state==9 and not previous and not g:HasPendingEvents())) then tempo(g,clock) else tempo(g,1) end
 if state==9 then acted=nil;event(g);return end
 previous=nil
 if state==6 and g:IsSimEnabled() and not g:HasPendingEvents() and miles>=first+target then
  if not acted then shot(g);acted=ticks end
  if ticks>=acted+3 then finish("PASS advanced "..(miles-first).." miles") end
 end
end
LoopAsync(100,function() ExecuteInGameThread(function() local ok,e=pcall(scan);if not ok then finish("FAIL "..tostring(e)) end end) end)