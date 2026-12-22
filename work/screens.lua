local out="C:/Users/royce/Documents/Codex/oregon-trail-modder/work/family-lab/report.txt"
local function log(s)
 local f=assert(io.open(out,"a"));f:write(s,"\n");f:close()
end
log("boot")
local h=require("UEHelpers")
local modeFile=io.open(out..".phase","r")
if not modeFile then return end
local mode=modeFile:read("*l")
modeFile:close()
if mode~="travel" and mode~="buy" and mode~="reload" then return end
log("phase "..mode)
if mode~="travel" then
RegisterBeginPlayPreHook(function(ctx)
 local obj=ctx:get()
 if obj:GetFullName():find("^BP_Travel_GameMode_C ") then
  log("travel begin")
  local function feed()
   local f=assert(io.open(out..".fixture","rb"));local data=f:read("*a");f:close();obj:SetLoadGameString(FString(data));log("fed")
  end
  RegisterHook("/Game/Blueprints/Core/BP_Travel_GameMode.BP_Travel_GameMode_C:RequestLoadGameString",function() log("bp request");feed() end)
  feed()
 end
end)
end
local screens={SCREEN_LIST}
local n=0
local function scan()
 local gm=h.GetGameModeBase()
 if not gm or not gm:IsValid() then return end
 n=n+1
 if n==1 then log(gm:GetFullName()) end
 if n==5 then StaticFindObject("/Script/Engine.Default__GameplayStatics"):OpenLevel(gm,FName("/Game/Maps/L_World"),true,FString("")) end
 if n>=10 and gm:GetFullName():find('BP_Travel') then

local db=StaticFindObject("/Script/TOTSimulation.Default__DatabaseAccess")
local options=gm:GetRouteOptions()
local s=n.." state="..gm:GetGameState().." miles="..gm:GetMilesTraveled().." money="..gm:GetMoneyAmount().." goods="..#gm:GetShopItems().." choices="
for _,o in ipairs(options) do local r=db:GetRoute(o:get(),gm);s=s..r.Name:ToString().."," end
if prev~=s:sub(3) then log(s);prev=s:sub(3) end
do
if n==10 and mode=="travel" then
 gm:SetSimEnabled(true)
 local party=gm:GetRandomCharacters(4)
 for _,o in ipairs(party) do gm:AddCharacter(o:get()) end
 log("party "..gm:GetCharacterCount())
 if gm:GetCharacterCount()==4 then gm:CharacterSetupComplete() end
end
if mode=="travel" and n==12 and gm:GetGameState()==2 then
 local wagons=gm:GetShopWagons()
 local kits=gm:GetShopStarterKits()
 log("wagons "..#wagons.." kits "..#kits)
 if #wagons>0 then gm:ShopSetWagon(wagons[1]:get().Item) end
 if #kits>0 then gm:AddShopStarterKit(kits[1]:get().Kit) end
 log("total "..gm:GetShoppingCartTotal())
 gm:ShopCheckout()
end
if n==10 then
 local fn=gm:GetClass():GetFullName():match("^[^ ]+ (.+)$")..":GameSave"
 log(fn)
 local ok,e=pcall(function() RegisterHook(fn,function(self,data) local str=data:get():ToString();log("save "..#str);saved=str;local f=assert(io.open(out..(mode=="reload" and ".reloaded" or ".fixture"),"wb"));f:write(str);f:close() end) end);if not ok then log(tostring(e)) end
end
local state=gm:GetGameState()
if n==14 then gm:SetEventsAllowed(false);gm:SetTravelEventsAllowed(false);gm:SetDepartLocation() end
if state==5 and not chosen then chosen=true;gm:SetRoute(options[1]:get());local w=gm:GetWaypointOptions();if #w>0 then gm:SetWaypoint(w[1]:get()) end
elseif state==5 then local walk=FindFirstOf("BP_PostLocationWalking_C");if walk:IsValid() and walk.IsWalking then walk.DistanceToUnpause=-1;walk:Update() else gm:SetSimEnabled(true) end
elseif state==6 then gm:SetSimTravelScale(10);gm:SetEventsAllowed(true);gm:SetTravelEventsAllowed(true)
elseif state==8 then local w=gm:GetWaypointOptions();if #w>0 then gm:SetWaypoint(w[1]:get()) end
elseif state==9 then
 local v=gm:GetEventVariable(FName("LifePair0"))
 log("day "..gm:GetDaysTotal().." pair "..v.." menu "..#gm:GetEventMenuOptions().." visual "..gm:GetEventVisualState())
 if v>0 then
  local page=gm:GetEventVariable(FName("Review"))
  if page>0 then
   if page~=last then last=page;age=0 end
   age=age+1
   if age==12 or (page==1 and age==30) then
    if page~=1 or age==30 then
     StaticFindObject("/Script/Engine.Default__KismetSystemLibrary"):ExecuteConsoleCommand(gm,FString("Shot SHOWUI"),nil)
     log("capture "..page)
     for _,cl in ipairs({"TextBlock","RichTextBlock"}) do
      for _,w in ipairs(FindAllOf(cl) or {}) do
       pcall(function()
        local txt=w:GetText():ToString()
        if w:IsVisible() and #txt>0 and w:GetFullName():lower():find("event") then
         local z=w:GetDesiredSize()
         if z.X>0 then log("size "..page.." "..math.floor(z.X).." "..math.floor(z.Y).." "..txt:sub(1,90)) end
        end
       end)
      end
     end
    end
   end
   if age>=(page==1 and 33 or 15) and age%3==0 then
    if page==#screens then log("end");n=-500;return end
    if screens[page]==1 then gm:SetMenuOption(0) else gm:SetEventContinue() end
   end
  end
 else
 gm:SetSimEnabled(true);gm:SetEventContinue()
 if gm:IsEventPaused() then gm:SetEventModelTravelProgress(1.0);gm:ResumeEvent() elseif n%5==0 then gm:EndEvent() end
 end
end
if n==2100 then log("end") end
end
end
end
LoopAsync(100,function() ExecuteInGameThread(function() local ok,e=pcall(scan);if not ok then log(tostring(e));log('end');n=-500 end end) end)
