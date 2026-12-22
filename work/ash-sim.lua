local out="C:/Users/royce/Documents/Codex/oregon-trail-modder/work/native-lab/report.txt"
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
   local f=assert(io.open(out..(mode=="buy" and ".fixture" or ".purchase"),"rb"));local data=f:read("*a");f:close();obj:SetLoadGameString(FString(data));log("fed")
  end
  RegisterHook("/Game/Blueprints/Core/BP_Travel_GameMode.BP_Travel_GameMode_C:RequestLoadGameString",function() log("bp request");feed() end)
  feed()
 end
end)
end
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
if mode=="travel" then
if n==10 then
 gm:SetSimEnabled(true)
 local party=gm:GetRandomCharacters(4)
 for _,o in ipairs(party) do gm:AddCharacter(o:get()) end
 log("party "..gm:GetCharacterCount())
 if gm:GetCharacterCount()==4 then gm:CharacterSetupComplete() end
end
if n==12 and gm:GetGameState()==2 then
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
 local ok,e=pcall(function() RegisterHook(fn,function(self,data) local str=data:get():ToString();log("save "..#str);saved=str;local f=assert(io.open(out..".fixture","wb"));f:write(str);f:close() end) end);if not ok then log(tostring(e)) end
end
local state=gm:GetGameState()
if n>=14 then
 if n==14 then gm:SetSimTravelScale(10) end
 if n%5==0 then log("paused "..tostring(StaticFindObject("/Script/Engine.Default__GameplayStatics"):IsGamePaused(gm)).." sim "..tostring(gm:IsSimEnabled()).." progress "..gm:GetRouteProgress().." mph "..gm:GetSimTravelSpeedMPH().." wp "..#gm:GetWaypointOptions()) end
 if state==3 then gm:SetSimEnabled(true)
 elseif state==4 and gm:GetMilesTraveled()>=17 then if saved and saved:find("ZZStudioTown49be85dd408e000002") then log("arrival saved");log("end");n=-500 end
 elseif state==4 then 
  gm:SetEventsAllowed(false)
  gm:SetTravelEventsAllowed(false)
  chosen=false;gm:SetDepartLocation()
 elseif state==5 and not chosen then chosen=true;gm:SetEventsAllowed(true)
  for _,o in ipairs(options) do local r=db:GetRoute(o:get(),gm); if r.Distance==10 or r.Distance==7 then log("select "..r.Distance);gm:SetRoute(o:get());break end end
  local wp=gm:GetWaypointOptions();if #wp>0 then gm:SetWaypoint(wp[1]:get()) end
 elseif state==5 then local walk=FindFirstOf("BP_PostLocationWalking_C"); if walk:IsValid() and walk.IsWalking then walk.DistanceToUnpause=-1.0;walk:Update() else gm:SetSimEnabled(true) end
 elseif state==9 then gm:SetEventContinue();if n%4==0 then gm:EndEvent() end
 elseif state==8 then local wp=gm:GetWaypointOptions();if #wp>0 then gm:SetWaypoint(wp[1]:get()) end
 elseif state==6 then gm:SetEventsAllowed(false);gm:SetSimTravelScale(10)
 end
end

elseif mode=="buy" then

if n==10 then
 local fn=gm:GetClass():GetFullName():match("^[^ ]+ (.+)$")..":GameSave"
 log(fn)
 local ok,e=pcall(function() RegisterHook(fn,function(self,data) local str=data:get():ToString();log("save "..#str);saved=str;local f=assert(io.open(out..".purchase","wb"));f:write(str);f:close() end) end);if not ok then log(tostring(e)) end
end
if n==14 and gm:GetMilesTraveled()==17 then gm:SetLocationShopEnter() end
if gm:GetMilesTraveled()==17 and gm:GetGameState()==2 then
 shopTicks=(shopTicks or 0)+1
 if shopTicks>=5 and not bought then
 local screen=FindFirstOf("WBP_Shop_Menu_C")
 if not (screen and screen:IsValid() and screen:IsVisible() and screen:GetParent():IsValid()) and shopTicks<45 then return end
 bought=true
 if screen and screen:IsValid() then log("screen "..screen:GetFullName().." visible "..tostring(screen:IsVisible()).." viewport "..tostring(screen:IsInViewport())) else log("no screen") end
 local parent=screen;for j=1,10 do if not parent or not parent:IsValid() then break end;log(parent:GetClass():GetFName():ToString().." shown "..tostring(parent:IsVisible()));parent=parent:GetParent() end
 local items=gm:GetShopItems()
 log("flour before "..gm:GetInventoryItemCount(items[1]:get().Item))
 local item=items[1]:get().Item
 assert(db:GetItem(item,gm).Name:ToString()=="Flour")
 gm:ShopAddItem(item)
 log("cart "..gm:GetShoppingCartTotal())
 gm:ShopCheckout()
 log("after "..gm:GetMoneyAmount().." owned "..gm:GetInventoryItemCount(item))
 end
end
if bought and saved and saved:find('"MoneySpent": 463') then log("checkout saved");log("end");n=-500 end
else
 if n==14 then
  assert(gm:GetGameState()==4 and gm:GetMilesTraveled()==17 and gm:GetMoneyAmount()==187)
  gm:SetLocationShopEnter()
 elseif n==19 then
  assert(gm:GetGameState()==2)
  local items=gm:GetShopItems()
  local flour=items[1]:get().Item
  assert(db:GetItem(flour,gm).Name:ToString()=="Flour")
  log("restored flour "..gm:GetInventoryItemCount(flour))
  assert(gm:GetInventoryItemCount(flour)==350)
  log("reload passed");log("end");n=-500
 end
end
 end
end
LoopAsync(150,function() ExecuteInGameThread(function() local ok,e=pcall(scan);if not ok then log(tostring(e));log('end');n=-500 end end) end)
