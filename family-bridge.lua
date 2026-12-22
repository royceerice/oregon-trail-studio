-- UE4SS, game thread only. No game writes or save contents.
local helper = require("UEHelpers")
local file = "C:/Users/royce/Documents/Codex/oregon-trail-modder/cache/family-live.json"
local function publish(v)
 local f=io.open(file,"w")
 if f then f:write("["..table.concat(v,",").."]");f:close() end
end
local registered=false
RegisterBeginPlayPreHook(function(ctx)
 if registered or not ctx:get():GetFullName():find("^BP_Travel_GameMode_C ") then return end
 registered=pcall(function()
  RegisterHook("/Game/Blueprints/Core/BP_Travel_GameMode.BP_Travel_GameMode_C:GameSave",function(_,data)
   local body=data:get():ToString():match('"ZZStudioFamily"%s*:%s*{%s*"Variables"%s*:%s*(%b{})')
   if not body then return end
   local values={}
   for i,k in ipairs({"Char1","Char2","Char3","Char4","Char2Found","Char3Found"}) do
    values[i]=body:match('"'..k..'"%s*:%s*(%d+)') or "0"
   end
   publish(values)
  end)
 end)
end)
local function readCamp()
 local gm=helper.GetGameModeBase()
 if not gm or not gm:IsValid() or not gm:GetFullName():find("^BP_Travel_GameMode_C ") or gm:GetGameState()~=9 then return end
 local v,found={},false
 for i=0,5 do
  local n=gm:GetEventVariable(FName("LifePair"..i))
  if n>=1030301 and n<16484816 then found=true else n=0 end
  v[i+1]=tostring(n)
 end
 if not found then return end
 publish(v)
end
LoopAsync(1000,function() ExecuteInGameThread(function() pcall(readCamp) end) end)
