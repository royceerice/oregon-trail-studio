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
 local ok,e=pcall(function() RegisterHook(fn,function(self,data) local str=data:get():ToString();log("save "..#str);saved=str;local f=assert(io.open(out..".matrix","wb"));f:write(str);f:close() end) end);if not ok then log(tostring(e)) end
end
local state=gm:GetGameState()
if n==90 then log("end") end
if state==4 and n>=14 and n>=(nextRest or 0) then
 local body=(saved or ""):match('"ZZStudioFamily"%s*:%s*{%s*"Variables"%s*:%s*(%b{})')
 local str=""
 if body then for _,k in ipairs({"Char1","Char2","Char3","Char4","Char2Found","Char3Found"}) do str=str..math.floor(tonumber(body:match('"'..k..'"%s*:%s*(%d+)'))/1030301) end end
 log("stages "..str.." "..((body or ""):match('"SearchCount"%s*:%s*(%d+)') or "-")); if saved then local ff=assert(io.open(out..".snap"..n,"wb"));ff:write(saved);ff:close() end;if body and body:find('"SearchCount"%s*:%s*6') then log("end");n=-500;return end
 if str=="541118" or n>44 then log("end");n=-500;return end
 nextRest=n+3;gm:SetDeathsAllowed(true);gm:SetEventsAllowed(true);gm:SetLocationRest()
elseif state==9 then log("event "..gm:GetEventVariable(FName("FamSlot0")).." members "..gm:GetCharacterCount());gm:SetEventContinue() end
end
end
end
LoopAsync(80,function() ExecuteInGameThread(function() local ok,e=pcall(scan);if not ok then log(tostring(e));log('end');n=-500 end end) end)
