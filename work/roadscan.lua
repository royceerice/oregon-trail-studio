local root="C:/Users/royce/Documents/Codex/oregon-trail-modder/work/"
local last=""
local function scan()
 local req=io.open(root.."scan.txt","r")
 if not req then return end
 local id=req:read("*l")
 req:close()
 if not id or last==id then return end
 last=id
 local f=io.open(root.."routes.txt","w")
 local mode,pattern=id:match("^(%a+) (.+)$")
 ForEachUObject(function(o)
  local name=o:GetFullName()
  if mode=="api" then
   if name:match("^Class /Script/") or name:match("^Function /Script/") or name:match("^ScriptStruct /Script/") then f:write(name,"\n") end
  elseif name:lower():find(pattern,1,true) then
   f:write(name,"\n")
   if mode=="props" and (name:match("^Class ") or name:match("^WidgetBlueprintGeneratedClass ")) then
    pcall(function() o:ForEachProperty(function(p) f:write("  ",p:GetFName():ToString(),"\n") end) end)
   end
  end
 end)
 f:close()
end
LoopAsync(1500,function() ExecuteInGameThread(scan) end)
