-- Prepended to both offscreen probes by their launchers. Never dismiss another
-- pause screen or discard cargo. One move per update, then reacquire the grid.
-- mend(g,stuck), optional: does one more thing a player would do (repair, turn, shift) and says whether it did;
-- stuck is true when nothing fits any more.
local function inventoryRecovery(log,fail,capture,mend)
 local phase,opened,ready=nil,0,0
 local function visible(name)
  for _,w in ipairs(FindAllOf(name) or {}) do
   if w:IsValid() and w:IsVisible() then return w end
  end
 end
 return function(g,tick)
  if not phase and not g:GetHasInventoryUnplaced() then ready=0;return false end
  if not phase then
   local popup=visible("WBP_Inventory_AbandonResources_Popup_C")
   if not popup then ready=0;return false end
   local b=popup.ReconsiderButton
   if not b:IsVisible() or not b:GetIsEnabled() then ready=0;return true end
   ready=ready+1
   if ready==13 then log("Inventory overflow");capture(g) end
   if ready>=16 then
    popup:BndEvt__ConfirmButton_K2Node_ComponentBoundEvent_1_OnClicked__DelegateSignature(b)
    log("REPACK");phase="grid";opened=tick;ready=0
   end
   return true
  end
  if tick-opened<15 then return true end
  local m=visible("WBP_Pause_Menu_C")
  if not m then
   if tick-opened>120 then fail("repack grid did not open") end
   return true
  end
  if not g:GetHasInventoryUnplaced() then
   capture(g);m:GoBack({});phase=nil;log("closed inventory")
   return true
  end
  if mend and mend(g,false) then opened=tick;return true end
  for i,o in ipairs(g:GetInventoryItems()) do
   local pos=o:get().Position
   if pos.X<0 or pos.Y<0 then
    for y=0,9 do for x=0,15 do
     local p={X=x,Y=y}
     if g:DoesInventoryFit(i-1,p,0) then
      g:MoveInventoryItem(i-1,p,0)
      log("moved "..i.." to "..x..","..y)
      opened=tick
      return true
     end
    end end
   end
  end
  if mend and mend(g,true) then opened=tick;return true end
  fail("no free upright cargo space")
  return true
 end
end
