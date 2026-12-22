-- StudioMap: opt-in only. Never write to simulation state or save data.
local helpers=require("UEHelpers")
local root="C:/Users/royce/Documents/Codex/oregon-trail-modder/work/"
local run,view
local function valid(o) return o and o:IsValid() end
local function clear()
 local v=view
 view=nil
 if not v then return end
 if valid(v.wagon) then pcall(function() v.wagon:SetRenderTranslation(v.original) end) end
 for _,w in ipairs(v.labels) do
  pcall(function() if valid(w) then w:RemoveFromParent() end end)
 end
end
local function loadTrail()
 local f=assert(io.open(root.."game-trail.txt","r"))
 local data=f:read("*a")
 f:close()
 assert(data:match("^TRAIL1\n") and data:match("\nEND\n$"),"Incomplete trail")
 local s={towns={},at=1,index=1,progress=0}
 for line in data:gmatch("[^\n]+") do
  local kind,a,b,c,d=line:match("^(.)|([^|]+)|([^|]+)|([^|]+)|([^|]+)$")
  if kind=="T" then
   table.insert(s.towns,{x=assert(tonumber(a))/100,y=assert(tonumber(b))/100,name=c,arrival=d,roads={}})
  elseif kind=="R" then
   local to=assert(s.towns[tonumber(b)])
   assert(tonumber(c)>0)
   table.insert(s.towns[tonumber(a)].roads,{to=tonumber(b),miles=tonumber(c),name=d})
  else assert(line=="TRAIL1" or line=="END") end
 end
 assert(s.towns[1] and #s.towns[1].roads>0)
 return s
end
local function meter()
 local gm=helpers.GetGameModeBase()
 if valid(gm) then
  local miles=gm:GetMilesTraveled()
  if type(miles)=="number" then return gm:GetAddress(),miles end
 end
end
local function advance(s)
 if not s.moving then return end
 local ok,id,m=pcall(meter)
 if not ok or not m then s.last=nil;return end
 if s.session~=id then s.last=nil;s.session=id end
 local delta=s.last and math.max(0,m-s.last) or 0
 s.last=m
 local r=s.towns[s.at].roads[s.index]
 s.progress=math.min(r.miles,s.progress+delta)
 if s.progress==r.miles then
  s.at=r.to;s.progress=0;s.index=1;s.moving=false;s.last=nil
  print("[StudioMap] Arrived at "..s.towns[s.at].name.."\n")
 end
end
local function label(v,x,y,text)
 local widget=StaticConstructObject(v.class,v.canvas)
 assert(valid(widget),"TextBlock unavailable")
 table.insert(v.labels,widget)
 widget:SetText(FText(text))
 widget:SetVisibility(4)
 local slot=v.canvas:AddChildToCanvas(widget)
 slot:SetAutoSize(true)
 slot:SetPosition({X=x,Y=y})
 slot:SetZOrder(50)
 return widget
end
local function paint(s,w)
 local canvas=w:GetParent()
 if not valid(canvas) or not valid(w.Slot) then clear();return end
 local lib=StaticFindObject("/Script/UMG.Default__SlateBlueprintLibrary")
 local size=lib:GetLocalSize(canvas:GetCachedGeometry())
 local width,height=size.X,size.Y
 if width<1 or height<1 then clear();return end
 local a=s.towns[s.at]
 local road=a.roads[s.index]
 local b=road and s.towns[road.to] or a
 local fraction=road and s.progress/road.miles or 0
 local key=table.concat({w:GetAddress(),canvas:GetAddress(),width,height,s.at,s.index},":")
 if not view or view.key~=key then
  clear()
  local offset=w.RenderTransform.Translation
  view={key=key,canvas=canvas,wagon=w,original={X=offset.X,Y=offset.Y},labels={},class=StaticFindObject("/Script/UMG.TextBlock")}
  if road then
   for i=1,19 do
    local t=i/20
    label(view,width*(a.x+(b.x-a.x)*t),height*(a.y+(b.y-a.y)*t),"·")
   end
   label(view,b.x*width,b.y*height+26,b.name)
  end
  label(view,a.x*width,a.y*height+26,a.name)
  view.status=label(view,12,10," ")
 end
 local message=road and (road.name.." > "..b.name.."   "..string.format("%.1f",road.miles-s.progress).." mi") or "Trail complete"
 if not s.moving then message=a.name.."   "..message..(road and "   Ctrl+F7 / F8" or "")..(a.arrival~="-" and ("\n"..a.arrival) or "") end
 if message~=view.message then view.status:SetText(FText(message));view.message=message end
 local pos=w.Slot:GetPosition()
 local anchor=w.Slot:GetAnchors().Minimum
 w:SetRenderTranslation({X=width*(a.x+(b.x-a.x)*fraction-anchor.X)-pos.X,Y=height*(a.y+(b.y-a.y)*fraction-anchor.Y)-pos.Y})
end
local function update()
 advance(run)
 for _,w in ipairs(FindAllOf("WBP_Map_CurrentPosition_C") or {}) do
  if valid(w) and w:IsVisible() and valid(w:GetParent()) then paint(run,w);return end
 end
 clear()
end
local function guard(fn)
 local ok,err=pcall(fn)
 if not ok then run=nil;clear();print("[StudioMap] "..tostring(err).."\n") end
end
local function bind(key,fn)
 RegisterKeyBind(key,{ModifierKey.CONTROL},function()
  ExecuteInGameThread(function() guard(fn) end)
 end)
end
bind(Key.F6,function()
 clear()
 if run then run=nil else run=loadTrail();update() end
end)
bind(Key.F7,function()
 if not run or run.moving then return end
 local n=#run.towns[run.at].roads
 if n>0 then run.index=run.index%n+1;update() end
end)
bind(Key.F8,function()
 if not run or run.moving or not run.towns[run.at].roads[run.index] then return end
 local id,m= meter()
 assert(m,"No active game mileage")
 run.session=id;run.last=m;run.moving=true;update()
end)
LoopAsync(350,function()
 if run then ExecuteInGameThread(function() if run then guard(update) end end) end
end)
