-- run a list of input steps and take screenshots: SHOTS env = path of a plan file:
-- each line "frames buttons [shot.png]" or "M addr len file" (hex RAM dump) e.g. "30 R" / "1 A out.png" (buttons: A B S T U D L R, '-' none)
local plan = os.getenv("PLAN")
for line in io.lines(plan) do
  local da, dl, df = line:match("^M%s+(%x+)%s+(%x+)%s+(%S+)")
  if da then
    local f = io.open(df, "w"); local a = tonumber(da, 16)
    for i = 0, tonumber(dl, 16) - 1 do f:write(string.format("%02X", memory.readbyte(a + i)), (i % 16 == 15) and "\n" or " ") end
    f:close()
  end
  local pa, pl, pf = line:match("^P%s+(%x+)%s+(%x+)%s+(%S+)")
  if pa then
    local f = io.open(pf, "w"); local a = tonumber(pa, 16)
    for i = 0, tonumber(pl, 16) - 1 do f:write(string.format("%02X", ppu.readbyte(a + i)), (i % 16 == 15) and "\n" or " ") end
    f:close()
  end
  local rf = line:match("^PC%s+(%S+)")
  if rf then local f = io.open(rf, "a"); f:write(string.format("%04X a=%02X x=%02X y=%02X\n", memory.getregister("pc"), memory.getregister("a"), memory.getregister("x"), memory.getregister("y"))); f:close() end
  local wa, wv = line:match("^W%s+(%x+)%s+(%x+)")
  if wa then memory.writebyte(tonumber(wa, 16), tonumber(wv, 16)) end
  local n, b, shot = line:match("^(%d+)%s+(%S+)%s*(%S*)")
  if n then
    local pad = {}
    if b:find("A") then pad.A = true end
    if b:find("B") then pad.B = true end
    if b:find("S") then pad.select = true end
    if b:find("T") then pad.start = true end
    if b:find("U") then pad.up = true end
    if b:find("D") then pad.down = true end
    if b:find("L") then pad.left = true end
    if b:find("R") then pad.right = true end
    for i = 1, tonumber(n) do joypad.set(1, pad); emu.frameadvance() end
    if shot ~= "" then gui.savescreenshotas(shot); emu.frameadvance() end
  end
end
os.exit(0)
