-- Headless leg-map probe for the isolated lab (copied into Mods/Probe/Scripts/main.lua by work/test-map.ps1).
-- Travels with the same accelerated, event-suppressed flow as ash-sim.lua and inspects the native
-- leg map widget at every arrival. Writes work/native-lab/map-report.txt.
local out="C:/Users/royce/Documents/Codex/oregon-trail-modder/work/native-lab/map-report.txt"
local function log(s)
 local f=assert(io.open(out,"a"));f:write(s,"\n");f:close()
end
log("boot")
local h=require("UEHelpers")
local modeFile=io.open(out..".phase","r")
if not modeFile then return end
local mode=modeFile:read("*l")
modeFile:close()
if mode~="map" then return end
log("phase "..mode)
local render=os.getenv('STUDIO_MAP_RENDER')=='1'
local stock=os.getenv("STUDIO_MAP_STOCK")=="1"
local target=tonumber(os.getenv("STUDIO_MAP_MILES") or "17")
local db=nil
local inspected={}
local animating=nil

local function locName(gm,loc)
 local ok,r=pcall(function() return gm:GetLocationVisuals(loc).DisplayName:ToString() end)
 return ok and r or "?"
end
local function vec(v) return string.format("%.1f,%.1f",v.X,v.Y) end

local menuClass=nil
local function getMenu(gm)
 local menu=FindFirstOf("WBP_Map_Menu_C")
 if menu and menu:IsValid() then return menu end
 if not menuClass or not menuClass:IsValid() then
  pcall(function() LoadAsset("/Game/UI/Map/WBP_Map_Menu.WBP_Map_Menu") end)
  menuClass=StaticFindObject("/Game/UI/Map/WBP_Map_Menu.WBP_Map_Menu_C")
 end
 if not menuClass or not menuClass:IsValid() then log("no menu class");return nil end
 local pc=StaticFindObject("/Script/Engine.Default__GameplayStatics"):GetPlayerController(gm,0)
 menu=StaticFindObject("/Script/UMG.Default__WidgetBlueprintLibrary"):Create(gm,menuClass,pc)
 log("created menu "..tostring(menu and menu:IsValid()))
 return menu
end

local function inspectMap(gm,tag)
 local menu=getMenu(gm)
 if not menu or not menu:IsValid() then log("map "..tag.." no menu");return nil end
 if render and not menu:IsInViewport() then menu:AddToViewport(500) end
 menu:CreateMap()
 local map=menu.CurrentMap
 if not map or not map:IsValid() then log("map "..tag.." no layout");return nil end
 if render and tag:find("depart") then
  map:RemoveFromParent()
  map:AddToViewport(9999)
  map:SetVisibility(0)
  map:SetRenderOpacity(1.0)
 end
 -- Same steps as the layout's PreConstruct/Construct, run explicitly so Slate timing does not matter.
 if #map.Locations==0 then map:CreateArrays() end
 -- WBP_Map_Node PreConstruct collapses every OptionButton (ubergraph offset 1363) before SetData
 -- re-shows the destinations. Slate never runs PreConstruct headlessly, so apply that step here.
 map.Locations:ForEach(function(i,e) e:get().OptionButton:SetVisibility(1) end)
 map:SetData()
 map:SetCurrentLocation()
 log("map "..tag.." layout "..map:GetClass():GetFName():ToString())
 local nodes=map.Locations
 local mapPath=map:GetFullName():match("^%S+ (.+)$")
 log("map "..tag.." nodes "..#nodes)
 nodes:ForEach(function(i,elem)
  local node=elem:get()
  local ll=db:GetLegLocation(node.LegLocationID,gm)
  local slot=node.Slot
  local pos=slot:IsValid() and vec(slot:GetPosition()) or "noslot"
  -- The pin's own LocationName, looked up by its object path. (A FindAllOf("TextBlock") scan can touch
  -- widgets of maps built earlier while they are being garbage collected, and crash the probe.)
  local label=""
  pcall(function()
   local tb=StaticFindObject(mapPath..".WidgetTree."..node:GetFName():ToString()..".WidgetTree.LocationName")
   if tb and tb:IsValid() then local t=tb.Text:ToString(); if t~="" then label=t.."|" end end
  end)
  local button=""
  pcall(function() button=" button "..tostring(node.OptionButton:GetVisibility()) end)
  log(string.format("node %d %s loc=%s label=%s pos=%s visual=%s%s",i,node:GetFName():ToString(),locName(gm,ll.Location),label,pos,ll.VisualLink:ToString(),button))
  -- Pin art as WBP_Map_Node.Draw left it: image slot size (SizeUV*SourceSize) and the material's Texture.
  local pin="pin "..i
  local ok,err=pcall(function()
   local img=node.DestinationImage
   pin=pin.." size "..vec(img.Slot:GetSize())
   local mid=img.Brush.ResourceObject
   local tex=mid:K2_GetTextureParameterValue(FName("Texture"))
   pin=pin.." tex="..((tex and tex:IsValid()) and tex:GetFName():ToString() or "none")
  end)
  if not ok then pin=pin.." error "..tostring(err) end
  log(pin)
 end)
 local cp=map.CurrentPosition
 if cp and cp:IsValid() and cp.Slot:IsValid() then log("wagon "..tag.." "..vec(cp.Slot:GetPosition()).." size "..vec(cp.Slot:GetSize()).." align "..vec(cp.Slot:GetAlignment())) else log("wagon "..tag.." none") end
 local path=gm:GetCurrentLegLocationPath()
 local s="path "..tag
 s=s.." count="..#path
 log(s)
 return map
end

local n=0
local function scan()
 local gm=h.GetGameModeBase()
 if not gm or not gm:IsValid() then return end
 n=n+1
 if n==1 then log(gm:GetFullName()) end
 if n==5 then StaticFindObject("/Script/Engine.Default__GameplayStatics"):OpenLevel(gm,FName("/Game/Maps/L_World"),true,FString("")) end
 if n<10 or not gm:GetFullName():find('BP_Travel') then return end
 db=StaticFindObject("/Script/TOTSimulation.Default__DatabaseAccess")
 if n==10 then
  gm:SetSimEnabled(true)
  local party=gm:GetRandomCharacters(4)
  for _,o in ipairs(party) do gm:AddCharacter(o:get()) end
  if gm:GetCharacterCount()==4 then gm:CharacterSetupComplete() end
 end
 if n==12 and gm:GetGameState()==2 then
  local wagons=gm:GetShopWagons()
  local kits=gm:GetShopStarterKits()
  if #wagons>0 then gm:ShopSetWagon(wagons[1]:get().Item) end
  if #kits>0 then gm:AddShopStarterKit(kits[1]:get().Kit) end
  gm:ShopCheckout()
 end
 if n<14 then return end
 if n==14 then gm:SetSimTravelScale(10) end
 if animating then
  animating.ticks=animating.ticks+1
  if render and animating.ticks==12 then
   -- The game may mount another map underneath the isolated layout.
   for _,other in ipairs(FindAllOf("WBP_Map_CurrentPosition_C") or {}) do
    if other:IsValid() and other:GetAddress()~=animating.map.CurrentPosition:GetAddress() then
     log("secondary map wagon "..other:GetFullName())
     other:SetVisibility(1)
    end
   end
   animating.map.CurrentPosition:SetVisibility(4)
  end
  if render and animating.ticks==16 then
   local lib=StaticFindObject('/Script/Engine.Default__KismetSystemLibrary')
   local pc=StaticFindObject('/Script/Engine.Default__GameplayStatics'):GetPlayerController(gm,0)
   lib:ExecuteConsoleCommand(gm,FString('Shot ShowUI'),pc)
   log('requested frame')
  end
  local cp=animating.map.CurrentPosition
  -- Where the wagon is drawn: slot position plus its render translation (curved roads, map-curves.mjs).
  local function shown()
   local s=cp.Slot:GetPosition()
   local tx,ty=0,0
   pcall(function() local t=cp.RenderTransform.Translation; tx,ty=t.X,t.Y end)
   return string.format("%.1f,%.1f",s.X+tx,s.Y+ty),string.format("%.1f,%.1f",tx,ty)
  end
  if cp:IsValid() and animating.ticks%3==1 then local v,t=shown(); log("anim "..animating.ticks.." "..v.." tr "..t) end
  local p=cp:IsValid() and (shown()) or ""
  if p==animating.last then animating.still=(animating.still or 0)+1 else animating.still=0 end
  animating.last=p
  -- The wagon may wait a moment before it leaves (a loading hitch): follow it for 80 ticks from its
  -- first movement, and give up after 400 ticks without any.
  animating.first=animating.first or p
  if p~=animating.first and not animating.moved then animating.moved=animating.ticks end
  if (animating.moved and (animating.still>=4 or animating.ticks-animating.moved>=80)) or animating.ticks>=400 then
   log("anim done "..p)
   if render then animating.map:RemoveFromParent() end
   animating=nil
   if stock then log("map passed");log("end");n=-100000 end
  end
  return
 end
 local state=gm:GetGameState()
 local miles=gm:GetMilesTraveled()
 if state==4 then
  local here=locName(gm,gm:GetLocation())
  if not inspected[miles] then
   inspected[miles]=true
   local map=inspectMap(gm,"arrive@"..miles)
   local options=gm:GetRouteOptions()
   local r=""
   for _,o in ipairs(options) do local rt=db:GetRoute(o:get(),gm);r=r..rt.Name:ToString().."->"..locName(gm,rt.End).."("..rt.Distance..") " end
   log("options "..r)
  end
  if miles>=target then log("map passed");log("end");n=-100000;return end
  gm:SetEventsAllowed(false)
  gm:SetTravelEventsAllowed(false)
  chosen=false;gm:SetDepartLocation()
 elseif state==3 then gm:SetSimEnabled(true)
 elseif state==5 and not chosen then chosen=true;gm:SetEventsAllowed(true)
  -- Choose the road the way a player does: click the destination pin on the leg map.
  local want=tonumber(os.getenv("STUDIO_MAP_PICK") or "0")
  local map=inspectMap(gm,"depart@"..miles)
  local picked=false
  if map then
   map.Locations:ForEach(function(i,e)
    if picked then return end
    local node=e:get()
    -- PreConstruct collapsed every button; SetData made only real destinations visible again.
    if node.OptionButton:GetVisibility()~=0 then return end
    local r=db:GetRoute(node.RouteID,gm)
    log("map option "..i.." "..r.Distance.." dest")
    if (stock and r.Name:ToString()=="Route01") or (not stock and (r.Distance==10 or r.Distance==7 or r.Distance==want)) then
     picked=node
     log("map select "..i.." "..r.Distance.." dest")

    end
   end)
  end
  if picked then map:SetRouteSelected(picked.RouteID);animating={map=map,ticks=0} end
  if stock and not picked then error("No stock route pin") end
  if not picked then
   log("map select fallback")
   for _,o in ipairs(gm:GetRouteOptions()) do local r=db:GetRoute(o:get(),gm); if r.Distance==10 or r.Distance==7 or r.Distance==want then log("select "..r.Distance);gm:SetRoute(o:get());break end end
  end
  local wp=gm:GetWaypointOptions();if #wp>0 then gm:SetWaypoint(wp[1]:get()) end
 elseif state==5 then local walk=FindFirstOf("BP_PostLocationWalking_C"); if walk:IsValid() and walk.IsWalking then walk.DistanceToUnpause=-1.0;walk:Update() else gm:SetSimEnabled(true) end
 elseif state==9 then gm:SetEventContinue();if n%4==0 then gm:EndEvent() end
 elseif state==8 then local wp=gm:GetWaypointOptions();if #wp>0 then gm:SetWaypoint(wp[1]:get()) end
 elseif state==6 then gm:SetEventsAllowed(false);gm:SetSimTravelScale(10)
 end
end
LoopAsync(150,function() ExecuteInGameThread(function() local ok,e=pcall(scan);if not ok then log(tostring(e));log('end');n=-100000 end end) end)
