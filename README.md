<p align="center"><img src="docs/images/title.jpg" alt="天雷只劈我 / Lightning Only Strikes Me" width="100%"></p>

<h1 align="center">天雷只劈我 / Lightning Only Strikes Me</h1>

<p align="center"><b>你飞出什么形状，天雷就变成什么招。</b><br><i>The shape you fly is the spell the lightning casts.</i></p>

<p align="center"><a href="https://bry-chen-05.github.io/lightning-only-strikes-me/"><strong>▶ 在线玩 / Play online</strong></a></p>

<p align="center">Barry Chen · itch.io <a href="https://itch.io/jam/ai-jam-6">AI Browser Game Jam 6</a>（主题 / theme: SHAPE UP）</p>

---

## 中文

3D 修仙飞剑动作游戏，浏览器直接玩，不用下载，中英双语。

天雷只劈你一个人。飞过的地方会留下一道痕，雷落下来时顺着这道痕走：

| 你飞出的形状 | 天雷变成 |
|---|---|
| 绕一圈 | **画地为牢**：圈里的全挨劈 |
| 急转两下 | **节外生枝**：每个弯都分叉 |
| 直冲一段 | **一往无前**：雷接着往前射穿 |
| 飞个 8 字 | **七零八落**：交叉的地方炸开 |

雷会先锁住你正要去的地方。换个方向飞出去，让雷劈在鬼身上。

- **五境一局，约 8 分钟：** 炼气、筑基、金丹、元婴、化神，渡过第五场天劫就白日飞升。
- **越往后越快：** 境界越高，预警越短，技能冷却也越短。
- **五个英雄，各有各的 J 和 K：** 一线（剑）、半影（影）、不响（钟）、采采（花）、惊蛰（雷）。
- **鬼怪只要死了就算经验，** 雷劈的、钟弹回去的都一样。
- **寿元就是血条。** 用完了可以向来世借，欠的由下一世来还。
- **三档难度：** 红圈预警从半秒、0.2 秒到完全没有。

| | 飞 | 技能 | 暂停 |
|---|---|---|---|
| 键盘 | WASD | J、K | Esc |
| 鼠标 | 移动鼠标 | 左键、右键 | Esc |
| 手机 | 左手拖动 | 右手两个按钮 | 右上角 |
| 手柄 | 左摇杆 | A、X | Start |

## English

A 3D xianxia flying-sword action game. It runs in the browser with nothing to download, in Chinese and English.

Lightning only ever strikes you. Wherever you fly you leave a trail, and when the bolt lands it runs along it:

| The shape you fly | What the lightning does |
|---|---|
| A ring | **Cage**: everything inside is struck |
| Two hard turns | **Fork**: it branches at every corner |
| A straight run | **Lance**: it keeps going, right through them |
| A figure eight | **Scatter**: it blows up where you crossed |

The bolt picks the spot you're heading for. Turn away in time and let the ghosts take it.

- **Five realms in about eight minutes.** Survive the fifth storm and you ascend.
- **It keeps getting quicker.** Every realm gives you less warning, and brings your skills back sooner.
- **Five heroes,** each with a J and a K of their own.
- **Every ghost that dies counts as XP,** however it died.
- **Your years are your health.** Run out and you can borrow from your next life, which has to pay it back.
- **Three difficulty levels,** from half a second of warning to none at all.

Keyboard: WASD, J, K, Esc. Mouse: move, left and right click. Touch: drag on the left, two buttons on the right. Gamepad: left stick, A, X.

---

<p align="center"><img src="docs/images/fight.jpg" width="49%" alt=""> <img src="docs/images/stars.jpg" width="49%" alt=""></p>
<p align="center"><img src="docs/images/storm.jpg" width="49%" alt=""> <img src="docs/images/ascend.jpg" width="49%" alt=""></p>

## 开发 / Development

没有依赖，也没有外部资源：画面是手写 WebGL2，模型、贴图、音乐和音效都由代码现场生成。
No dependencies and no asset files: a hand-written WebGL2 renderer, with every model, texture, tune and sound made in code.

- `index.html` 直接打开就能玩 / open it to play
- `js/core.js` 规则与数值 / rules and numbers · `js/view.js` 画面 / drawing · `js/audio.js` 声音 / sound · `js/text.js` 双语文案 / both languages
- `js/sculpt.js` 建模工具 / modelling tools · `js/heroes.js` 英雄 / heroes · `js/ghosts.js` 鬼怪 / ghosts · `js/land.js` 山石 / peaks
- `python3 tools/build.py` 打包成单文件和 itch.io 用的 zip / packs one file and a zip for itch.io in `dist/`
- `tools/bots.js` 机器人试玩，用来调平衡 / bots that play the game, for balancing

代码、模型、音乐由 AI（Claude）生成，创意方向与试玩反馈：Barry Chen。
Code, models and music were made with AI (Claude). Direction and playtesting by Barry Chen.
