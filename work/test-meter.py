import sys,tempfile,time
from pathlib import Path
sys.path.insert(0,'work/lua-test-lib')
from lupa.lua54 import LuaRuntime
lua=LuaRuntime()
lua.execute("""
function LoopAsync(ms,fn) tick=fn end
function ExecuteInGameThread(fn) fn() end
gm={IsValid=function() return true end,GetAddress=function() return 99 end,GetMilesTraveled=function() return 13.5 end}
package.loaded.UEHelpers={GetGameModeBase=function() return gm end}
""")
with tempfile.TemporaryDirectory(dir='work') as d:
    root=Path(d)
    src=Path('work/trail-meter.lua').read_text()
    lua.execute(src.replace(str(Path('work').resolve().as_posix()),root.as_posix()))
    out=root/'meter-output.txt'
    request=root/'meter-request.txt'
    tick=lua.globals().tick
    tick()
    assert not out.exists()
    request.write_text(str(int(time.time())+6))
    tick()
    assert out.read_text().strip()=='99 13.5'
    lua.execute('gm=nil')
    tick()
    assert not out.read_text()
    request.write_text('1')
    out.unlink()
    tick()
    assert not out.exists()
print('Lua 5.4 idle, active, missing mode and expiry passed')
