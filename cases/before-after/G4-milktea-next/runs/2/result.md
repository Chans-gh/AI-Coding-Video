I've fixed both things, and new horizontal and vertical versions are in `成片/v2/`. The original v1 is untouched in `成片/v1/`.

**1. 「哪款卖得最好」**
- Each item now has a tag on the right, under the heading 「比上周」. The tag pops up as that item's bar finishes growing: green with an up arrow if it sold more, red with a down arrow if it sold less:
  - 杨枝甘露 ▲109 杯
  - 柠檬绿茶 ▲218 杯
  - 芋泥波波奶茶 ▼64 杯
  - 黑糖珍珠鲜奶 ▼26 杯
  - 白桃乌龙 ▲80 杯
- After 「本周冠军」 appears, the sentence 「上周第一是芋泥波波奶茶」 shows up: top-right in the horizontal version, below the bars in the vertical one. The 芋泥波波奶茶 row also gets a small 「上周第一」 tag, so you can see straight away that first place changed hands.
- I added a short sound effect for when 「上周第一」 pops up, using the same sound as the other tags.

**2. The 「每款每天卖了多少」 table:** each number is now white or dark brown, whichever stands out more against its cell. Numbers like 98, 104 and 97 that were hard to read are now dark brown and easy to see.

**What I checked:**
- I compared the change numbers one by one against both weeks' tables.
- I went through frames of both versions, including while the bars and tags are still animating. Nothing overflows the frame or overlaps.
- I compared v2 against v1 frame by frame. The opening total, 「哪天最忙」 and the summary at the end are identical. The total length is still 23 seconds, and the volume is unchanged.
- The sound is also identical to v1, apart from the new effect at about 8.7 seconds. The background music hasn't changed at all.
