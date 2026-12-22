local helpers=require("UEHelpers")
local root="C:/Users/royce/Documents/Codex/oregon-trail-modder/work/"
local function sample()
 local f=io.open(root.."meter-request.txt","r")
 if not f then return end
 local untilTime=tonumber(f:read("*l"))
 f:close()
 if not untilTime or os.time()>untilTime then return end
 local ok,id,miles=pcall(function()
  local gm=helpers.GetGameModeBase()
  if gm and gm:IsValid() then return tostring(gm:GetAddress()),gm:GetMilesTraveled() end
 end)
 local out=io.open(root.."meter-output.txt","w")
 if out then
  if ok and type(miles)=="number" then out:write(id," ",tostring(miles),"\n") end
  out:close()
 end
end
LoopAsync(750,function() ExecuteInGameThread(sample) end)
