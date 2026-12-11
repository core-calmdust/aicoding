-- run a list of input steps and take screenshots: SHOTS env = path of a plan file:
-- each line "frames buttons [shot.png]" e.g. "30 R" / "1 A out.png" (buttons: A B S T U D L R, '-' none)
local plan = os.getenv("PLAN")
for line in io.lines(plan) do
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
