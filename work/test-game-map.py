from pathlib import Path
import sys
sys.path.insert(0,'work/lua-test-lib')
from lupa.lua54 import LuaRuntime
lua=LuaRuntime()
lua.execute("""
Key={F6=6,F7=7,F8=8}
ModifierKey={CONTROL=17}
keys={}
function RegisterKeyBind(k,mods,f) keys[k]=f end
function LoopAsync(ms,f) tick=f end
function ExecuteInGameThread(f) f() end
local function noop() end
local function yes() return true end
miles=100
gm={IsValid=yes,GetAddress=function() return 123 end,GetMilesTraveled=function() return miles end}
package.loaded.UEHelpers={GetGameModeBase=function() return gm end}
canvas={IsValid=yes,GetAddress=function() return 42 end,GetCachedGeometry=noop,
 AddChildToCanvas=function() return {SetAutoSize=noop,SetPosition=noop,SetZOrder=noop} end}
function StaticFindObject() return {GetLocalSize=function() return {X=1000,Y=500} end} end
count=0
function StaticConstructObject()
 count=count+1
 return {IsValid=yes,SetText=function(_,v) status=v end,SetVisibility=noop,RemoveFromParent=function() count=count-1 end}
end
function FText(s) return s end
w={IsValid=yes,IsVisible=yes,GetParent=function() return canvas end,GetAddress=function() return 21 end,
 Slot={IsValid=yes,GetPosition=function() return {X=100,Y=50} end,GetAnchors=function() return {Minimum={X=0,Y=0}} end},
 RenderTransform={Translation={X=5,Y=6}},SetRenderTranslation=function(_,p) x,y=p.X,p.Y end}
function FindAllOf() return hidden and {} or {w} end
""")
lua.execute(Path('work/game-map.lua').read_text(encoding='utf-8-sig'))
lua.execute("""
tick();assert(count==0)
keys[6]();assert(x==750 and y==200 and count==22)
keys[8]();miles=103.5;tick();assert(x==600 and y==250)
hidden=true;tick();assert(count==0 and x==5 and y==6)
miles=109;tick();hidden=false;tick()
assert(math.abs(x-450)<0.01 and y==300 and status:find("Ash Ford"))
keys[8]();miles=119;tick();assert(status:find("Trail complete") and x==50)
keys[6]();assert(x==5 and y==6 and count==0)
keys[6]();keys[7]();assert(status:find("Salmon Ridge"))
keys[8]();miles=135;tick();assert(math.abs(x-380)<0.01 and status:find("Pine descent"))
keys[6]();assert(count==0)
""")
print("Mock map widget, both forks, mileage, off-map arrival and translation cleanup passed")
