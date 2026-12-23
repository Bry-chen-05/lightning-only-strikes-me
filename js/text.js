/* Every word on screen, in both languages. N.s('key', {n: 3}) picks the current one. */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {});
  N.lang = 'zh';
  const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);

  const T = {
    title: ['天雷只劈我', 'Lightning Only Strikes Me'],
    tag: ['你飞出什么形状，天雷就变成什么招。', 'Whatever shape you fly, the lightning casts.'],
    start: ['开始', 'Play'], startN: ['第 {n} 世', 'Begin life {n}'], startUp: ['再飞一次', 'Fly again'], wipe: ['从头来过', 'Start over'], wipeQ: ['忘掉所有前世，从第一世重来？', 'Forget every past life and start from the first?'], yes: ['忘掉', 'Forget them'], no: ['算了', 'Never mind'],
    credit: ['Barry Chen 作品 · 代码、模型、音乐由 AI 生成', 'A game by Barry Chen · code, models and music made with AI'],
    ctl: { keys: ['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 飞　<kbd>J</kbd><kbd>K</kbd> 出招　<kbd>Esc</kbd> 暂停', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> fly　<kbd>J</kbd><kbd>K</kbd> skills　<kbd>Esc</kbd> pause'], mouse: ['<b>鼠标</b> 飞　<b>左键</b> <b>右键</b> 出招　<kbd>Esc</kbd> 暂停', '<b>Mouse</b> fly　<b>Left</b> and <b>right button</b> skills　<kbd>Esc</kbd> pause'], touch: ['<b>左手</b> 按住推着飞　<b>右手</b> 点招', '<b>Left thumb</b> fly　<b>Right thumb</b> skills'], pad: ['<b>左摇杆</b> 飞　<b>A</b> <b>X</b> 出招', '<b>Left stick</b> fly　<b>A</b> and <b>X</b> skills'] },
    toMouse: ['改用鼠标', 'Use a mouse'], toKeys: ['改用键盘', 'Use the keyboard'],
    /* what the two buttons are called on whatever you're holding */
    jName: { keys: ['J', 'J'], mouse: ['左键', 'the left button'], pad: ['A', 'A'] }, kName: { keys: ['K', 'K'], mouse: ['右键', 'the right button'], pad: ['X', 'X'] }, quoted: ['「{n}」', '“{n}”'], jShort: { keys: 'J', mouse: ['左键', 'L'], pad: 'A' }, kShort: { keys: 'K', mouse: ['右键', 'R'], pad: 'X' },
    other: ['EN', '中文'], sound: ['声音', 'Sound'], calmFx: ['少闪屏', 'Fewer flashes'], diff: ['难度', 'Difficulty'], levels: [['简单', '中等', '困难', '逆天', '死劫'], ['Easy', 'Normal', 'Hard', 'Defiant', 'Doom']], levelD: [['落雷前红圈闪半秒。渡完劫回血 50%', '红圈只闪 0.2 秒。渡完劫回血 40%', '没有红圈，听拍子躲。渡完劫回血 30%', '没有红圈，雷常常连劈两道。渡完劫回血 20%', '雷最急，鬼最凶，也没人借寿给你。渡完劫只回 10%'], ['Red for half a second before it lands. A tribulation gives back 50% of your life', 'Red for a fifth of a second. A tribulation gives back 40%', 'No warning, go by the beat. A tribulation gives back 30%', 'No warning, and the bolt often comes twice. A tribulation gives back 20%', 'Quickest bolts, fiercest ghosts, nobody to borrow from. A tribulation gives back only 10%']], full: ['全屏', 'Full screen'], on: ['开', 'on'], off: ['关', 'off'],
    paused: ['停一停', 'Paused'], resume: ['接着飞', 'Keep flying'], quit: ['回到标题', 'Quit to title'],
    who: ['第 {n} 世 · {h}<br>{w}', 'Life {n} · {h}<br>{w}'], yr: ['年', (p) => (p.n === 1 ? 'year' : 'years')], thr: ['魔道', 'The Dark Path'],
    realms: [['炼气', '筑基', '金丹', '元婴', '化神', '炼虚', '合体', '涅槃', '大帝', '人仙', '地仙', '玄仙', '金仙', '太乙金仙', '大罗金仙', '道元', '混元', '天神', '神王', '神皇', '主宰'], ['First Breath', 'Foundation', 'Golden Core', 'Nascent Soul', 'Divinity', 'Void', 'Union', 'Nirvana', 'Great Emperor', 'Mortal Immortal', 'Earth Immortal', 'Arcane Immortal', 'Golden Immortal', 'Taiyi Immortal', 'Daluo Immortal', 'Dao Origin', 'Primal Chaos', 'Celestial', 'God King', 'God Emperor', 'Sovereign']],
    worlds: [['凡界', '灵界', '仙界', '神界'], ['Mortal World', 'Spirit World', 'Immortal World', 'Divine World']],
    /* the one bar */
    left: ['还差约 {n} 只', 'about {n} ghosts to go'], leftD: ['还差约 {n} 人', 'about {n} to go'], lacks: ['修为满了，还差 {n} 件天材地宝', (p) => 'Ready. ' + pl(p.n, 'treasure', 'treasures') + ' to find'], ready: ['晋级！', 'Through!'], folds: ['雷劫还剩 {n} 重', (p) => pl(p.n, 'fold', 'folds') + ' of thunder left'], toTop: ['飞升', 'Ascend'], toDark: ['魔主', 'Dark Lord'], trib: ['渡劫', 'Tribulation'],
    limit: ['寿限 {n} 年', 'You may live {n} years'], flyUp: ['飞升 · {w}', 'Ascending to the {w}'], healed: ['回血 {n}%', '+{n}% life'],
    flow: ['连躲 <b>{n}</b>', '<b>{n}</b> in a row'],

    /* first steps */
    t_fly: { mouse: ['动鼠标，飞起来', 'Move the mouse to fly'], keys: ['WASD，飞起来', 'WASD to fly'], touch: ['左手按住拖动，飞起来', 'Drag with your left thumb to fly'], pad: ['左摇杆，飞起来', 'Left stick to fly'] },
    t_fly2: ['飞过的地方，会留下一道痕', 'You leave a trail behind you'],
    t_dodge: ['从它们身边飞过去，让身后的痕扫到它们', 'Fly past them. Let your trail touch them'], t_dodge2: ['天雷要来了，它只劈你', 'The lightning is coming, and only for you'],
    t_lock: ['雷锁住前面那个圈了。换个方向，飞出去！', 'It has picked that circle. Turn and fly out of it!'], t_lock2: ['它总挑你正要去的地方。圈一红，马上就落', 'It always picks where you’re heading. Red means it’s about to land'],
    t_ring: ['这个鬼将怕圈。绕着它飞一圈', 'This captain fears the ring. Fly one around him'], t_ring2: ['碰到自己的痕，圈就合上了', 'Touch your own trail and the ring closes'],
    t_held: ['圈住了！等雷锁定，往外一拐', 'Got him! When the bolt picks its spot, break away'], t_held2: ['鬼将一散，他那一队跟着散', 'When the captain goes, his whole band goes with him'],
    t_lance: ['它怕直。对准它，直直冲过去', 'He fears the straight line. Fly right at him'], t_lance2: ['雷一锁定你就拐开，它会接着往前冲', 'When it picks its spot, swerve. The bolt keeps going'],
    t_fork: ['它怕折。在它身边急转两下，像个 Z', 'He fears the zigzag. Turn hard twice beside him, like a Z'], t_fork2: ['每个急弯，雷都会分叉', 'Lightning branches off at every hard turn'],
    t_eight: ['它怕 8 字。左一圈，右一圈', 'He fears the eight. One loop left, one loop right'], t_eight2: ['交叉的地方会炸开', 'It blows up where you crossed'],
    t_two: ['两张符，得飞两种形状', 'Two signs, two shapes'], t_two2: ['一笔飞完两种，寿元拿得更多', 'Land both in one stroke for even more years'], t_snap: ['缺口不大，雷会自己合上', 'If the gap is small, the lightning closes the ring for you'],
    t_go: ['鬼将贴什么符，就飞什么形状', 'Whatever sign they wear, fly that shape'], t_go2: ['寿元每秒都在烧。劈得越多，活得越久', 'Your years are always burning. Every ghost you strike gives some back'],
    /* the first time K would do some good, the world stops and says so */
    k_sword: ['线上有鬼了。按 {k}！', 'There are ghosts on your line. Press {k}!'], k_sword2: ['飞剑沿着你画的线，一路杀回来', 'A sword rides the line you drew, all the way home'], k_catch: ['剑到手了，再按 {k}！', 'It’s nearly in your hand. {k} again!'], k_catch2: ['接住它，它就再杀一趟，更宽更狠', 'Catch it and it goes round once more, wider and harder'],
    k_shade: ['影子还在那边。按 {k}！', 'Your shadow is still over there. Press {k}!'], k_shade2: ['和它换位，圈当场合上', 'Trade places with it and the ring snaps shut'],
    k_bell: ['被围住了。按 {k}！', 'You’re surrounded. Press {k}!'], k_bell2: ['三秒里谁也伤不到你，撞谁谁散', 'For three seconds nothing can hurt you. Ram them'],
    k_bloom: ['线上有鬼了。按 {k}！', 'There are ghosts on your line. Press {k}!'], k_bloom2: ['把它们的寿元吸过来，线还留着，等雷来劈', 'Drink their years. The line stays for the bolt to follow'],
    k_fiend: ['线上有人了。按 {k}！', 'There are people on your line. Press {k}!'], k_fiend2: ['线变成血河，踩进去的走不了', 'The line turns into a river of blood, and whoever is in it stays in it'],
    k_storm: ['招画好了。按 {k}，现在就叫雷！', 'It’s drawn. Press {k} and call the bolt now!'], k_storm2: ['花一点寿元。雷马上到，记得飞出圈', 'It costs a little life, and it’s quick. Get out of its circle'],
    t_trib: ['天劫来了，一共 {n} 重', 'A tribulation: {n} folds of thunder'], t_trib2: ['没有鬼，只有雷。躲开一道，破一重', 'No ghosts, only lightning. Every bolt you dodge breaks a fold'],
    t_verse: ['天在画「{n}」。你也画一个，把雷打回去', 'Heaven is drawing the {n}. Draw it back'], t_verse2: ['顺着空出来的路飞就行，一下破三重', 'Just follow the way through. That breaks three folds at once'],
    t_gem: ['这一境，还得找到天材地宝', 'This realm asks for a treasure too'], t_gem2: ['它就长在这片云海里，跟着箭头飞过去', 'It’s somewhere in these clouds. Follow the arrow'], t_full: ['修为满了，还差 {n} 件天材地宝', (p) => 'You’re ready. ' + pl(p.n, 'treasure', 'treasures') + ' still to find'], t_full2: ['跟着屏幕边的箭头去找', 'Follow the arrow at the edge of the screen'],
    t_book: ['附近掉了一本功法', 'Somebody’s manual has turned up nearby'], t_book2: ['跟着书形的箭头去捡，过一会儿就没了', 'Follow the book at the edge of the screen. It won’t wait long'],
    t_late: ['雷落在圈里。圈一出现就换方向，飞出去', 'It lands inside the circle. The moment you see one, turn and get out'], t_blind: ['雷总劈你正要去的地方。快落时换个方向', 'It strikes where you’re heading. Turn away just before the beat'],
    j_sword: ['来不及拐弯？按 {j}！', 'No time to turn? Press {j}!'], j_sword2: ['一下冲出圈，雷劈在你身后', 'Dash clean out of the circle'], j_shade: ['影子能替你挨雷。按 {j}！', 'Your shadow can take this one. Press {j}!'], j_shade2: ['你闪开，影子留在原地', 'You slip away, it stays behind'], j_bell: ['不用躲。按 {j}，扣钟！', 'No need to dodge. Press {j} and raise the bell!'], j_bell2: ['雷快落到头上时按，连雷带鬼一起弹开', 'Press just before it lands. Bolt and ghosts both bounce off'], j_bloom: ['按 {j}，散成花瓣！', 'Press {j} and come apart in petals!'], j_bloom2: ['雷从花瓣里穿过去，伤不到你', 'The bolt goes straight through you'], j_storm: ['按 {j}，冲出去！', 'Press {j} and dash out!'], j_storm2: ['能连冲两次，第二下还能换方向', 'You have two. The second can go another way'], j_fiend: ['按 {j}，化成血影冲出去！', 'Press {j} and rush out as blood!'], j_fiend2: ['撞上谁，谁的寿元归你', 'Whoever you go through, their years are yours'],

    /* who you are this time */
    pickH: ['这一世，投胎成谁？', 'Who are you this time?'], pickGo: ['就投这个', 'Be born'], pickFirst: ['第一次玩，选这个', 'New here? Start with this one'], deaf: ['先点一下画面，按键才进得来', 'Click the game once so it can hear your keys'], back: ['返回', 'Back'], pickKeys: ['<kbd>W</kbd><kbd>S</kbd> 换行　<kbd>A</kbd><kbd>D</kbd> 挑选　<kbd>J</kbd> 确定　<kbd>K</kbd> 返回', '<kbd>W</kbd><kbd>S</kbd> row　<kbd>A</kbd><kbd>D</kbd> choose　<kbd>J</kbd> go　<kbd>K</kbd> back'], cardKeys: ['<kbd>A</kbd><kbd>D</kbd> 挑　<kbd>J</kbd> 拿', '<kbd>A</kbd><kbd>D</kbd> choose　<kbd>J</kbd> take'],
    hero: {
      sword: { g: '剑', n: ['一线', 'Yixian'], w: ['剑', 'Sword'], r: ['伤害', 'Damage'], q: ['画了半辈子直线，圈倒画得最圆。', 'Half a lifetime of straight lines, and the roundest circles you ever saw.'], j: ['闪', 'Dash'], jd: ['往前一冲，冲出雷圈，也能从鬼中间穿过去', 'Dart ahead, out of the circle or straight through ghosts'], k: ['回锋', 'Homeward'], kd: ['飞剑沿着你画的线杀回来。到手那一瞬再按一次，回一点寿元，再杀一趟', 'A sword rides your line home. Press again as it reaches you to win back a little life and send it round once more'] },
      shade: { g: '影', n: ['半影', 'Banying'], w: ['影', 'Shade'], r: ['位移', 'Mobility'], q: ['影子先到，人随后就来。', 'The shadow gets there first. The rest follows.'], j: ['脱影', 'Slip'], jd: ['人闪开，影子留下挨雷，还能换回一点寿元。鬼分不清，先去追影子', 'Slip away and leave your shadow to take the bolt. You win back a little life, and ghosts chase it too'], k: ['换影', 'Swap'], kd: ['和影子换位，中间拉起一道线，圈当场合上', 'Trade places with your shadow. A line snaps taut between you and closes the ring'] },
      bell: { g: '钟', n: ['不响', 'Buxiang'], w: ['钟', 'Bell'], r: ['保命', 'Survival'], q: ['敲了三十年钟，头一回有雷答应。', 'Thirty years of ringing bells, and at last the thunder answers.'], j: ['扣钟', 'Toll'], jd: ['不躲，雷快落下时拿钟硬接，连雷带鬼都弹回去，还能敲出几年寿元', 'Don’t dodge. Raise it just before the bolt lands. Bolt and ghosts bounce off, and you gain a few years'], k: ['金钟罩', 'Great Bell'], kd: ['三秒里谁也伤不到你，天雷也不用躲，撞谁谁散', 'For three seconds nothing can hurt you, not even the bolt. Ram anything you like'] },
      bloom: { g: '花', n: ['采采', 'Caicai'], w: ['花', 'Bloom'], r: ['回血', 'Healing'], q: ['看见花就摘，看见鬼也摘。', 'Picks flowers. Picks ghosts too.'], j: ['化花', 'Scatter'], jd: ['散成花瓣穿过去，一边躲，一边还能画', 'Come apart in petals. Nothing can touch you, and you keep drawing'], k: ['采', 'Harvest'], kd: ['吸走线上每只鬼的寿元。线还留着，天雷照样顺着它劈', 'Drink the years of every ghost on your line. The line stays, and the bolt still follows it'] },
      storm: { g: '雷', n: ['惊蛰', 'Jingzhe'], w: ['雷', 'Storm'], r: ['爆发', 'Burst'], q: ['别人躲雷，这位嫌雷来得慢。', 'Others run from lightning. This one finds it slow.'], j: ['连闪', 'Double Step'], jd: ['能接连闪两次', 'Two short dashes, one after the other'], k: ['引雷', 'Beckon'], kd: ['花一点寿元，马上再叫一道雷，这道雷拿回的寿元多一半', 'Spend a little life to call another bolt right now. It wins back half as much again'] },
      fiend: { g: '魔', n: ['无赦', 'Wushe'], w: ['魔', 'Fiend'], r: ['机动', 'Speed'], q: ['飞得最快，寿元也烧得最快。来杀你的全是正道。', 'Fastest to fly, fastest to burn out. Everyone who comes for you is righteous.'], j: ['血影', 'Blood Rush'], jd: ['化成血影穿过去，撞上的挨一刀，寿元归你。撞得越多，好得越快', 'Rush through as blood. Whoever you hit is cut and you keep their years. The more you hit, the sooner it’s back'], k: ['血河', 'Blood River'], kd: ['身后的线变成血河，踩进去的走不动，一直流血。化神以后，倒下的会爬起来给你当小弟', 'Your line becomes a river that holds them and bleeds them. From Divinity on, some who fall get up again on your side'] }
    },

    /* pops */
    learn: ['学会了「{n}」', 'You learned {n}'], many: [['', '', '一笔双招', '一笔三招', '一笔四招'], ['', '', 'Two in one stroke', 'Three in one stroke', 'All four in one stroke']],
    close: ['险！', 'Close!'], hitN: ['{n} 连', '×{n}'], caught: ['圈住 {n}', '{n} held'], lost: ['−{n} 年', (p) => '−' + pl(p.n, 'year', 'years')], gain: ['+{n} 年', (p) => '+' + pl(p.n, 'year', 'years')], ward: ['符挡住了', 'Warded'],
/* what each realm gives you, said once when you get there and again when you pause */
    gift: [
      { eight: ['能画 8 字了', '左一圈右一圈，交叉的地方炸开。一笔画出几样形状，拿回的寿元更多'], pearl: ['雷丹', '躲两次雷，或画成一个形状，丹就满了。下次躲开，它会炸开'], soul: ['元婴出窍', '它跟着你飞，也留一道痕。你险闪时，它替你杀出去'], field: ['化神法域', '画成形状再躲开，那片地就归你。鬼变慢，它们的雷也落不进来'], rift: ['虚空裂隙', '画成形状再躲开，雷会把天劈出一道口子，把鬼吸进去碾碎'], titan: ['法相天地', '每画成三个形状，一尊巨大的你从云里起来，一掌拍下去'], phoenix: ['涅槃重生', '寿元烧尽时，浴火再活一次。每一界只有一回'], awe: ['帝威', '连躲五道雷，满场的鬼都跪下，鬼将身上的符也烧掉一张'], seal: ['八卦阵', '圈过的地方留下八卦，过一拍再劈一次'], tree: ['雷树', '分叉的雷再长出分叉，一路传下去'], dragon: ['雷龙', '直冲射出去的雷化成一条龙，自己追着鬼咬'], taiji: ['太极图', '8 字炸开的地方转起太极，把鬼卷进去磨'], three: ['三花聚顶', '雷丹变成三颗，次次都满，还会自己找鬼多的地方'], trio: ['一气化三清', '元婴变成三个，险闪时一起杀出去'], ground: ['言出法随', '躲开一道雷，脚下就是你的法域，不用画形状'], echo: ['混元一气', '一笔画出两样形状，同一道雷会再劈一遍'], armor: ['神雷甲', '每一拍，身上的雷自己电身边的三个鬼'], giant: ['万丈法相', '每画成一个形状，法相就拍一掌'], judge: ['天罚', '每躲开一道雷，天就替你罚一个鬼将'], tame: ['天雷归你管', '天雷不劈你了，你往哪儿飞，它就劈哪儿最密的鬼'] },
      { eight: ['Figure Eight', 'One loop left, one loop right, and it blows up where you crossed. Several shapes in one stroke win back more years'], pearl: ['Thunder Pearl', 'Two dodges or one shape will fill it. Your next dodge sets it off'], soul: ['Spirit Twin', 'It flies beside you with a line of its own, and strikes when you dodge close'], field: ['Holy Ground', 'Fly a shape, dodge, and that ground is yours. Ghosts slow down and their lightning can’t land'], rift: ['Rift', 'Fly a shape, dodge, and the bolt tears the sky open. Ghosts are dragged in and crushed'], titan: ['The Giant', 'Every third shape, a giant you rises out of the clouds and brings its hand down'], phoenix: ['Rebirth', 'When your years run out, you rise again in fire. Once in every world'], awe: ['Majesty', 'Dodge five bolts in a row and every ghost kneels. Captains lose a sign'], seal: ['Eight Trigrams', 'Every ring leaves the trigrams behind, and they strike again a beat later'], tree: ['Thunder Tree', 'Every fork of lightning grows forks of its own'], dragon: ['Thunder Dragon', 'Your lance turns into a dragon and goes hunting'], taiji: ['Yin and Yang', 'Where an eight goes off, black and white begin to turn, and grind up whoever is near'], three: ['Three Flowers', 'Three pearls now, full every time, and two of them find a crowd by themselves'], trio: ['Three Pure Ones', 'Your twin is three now, and they strike together'], ground: ['Word Is Law', 'Every bolt you dodge leaves holy ground, shape or no shape'], echo: ['Primal Echo', 'Two shapes in one stroke, and the same bolt falls again'], armor: ['Thunder Armour', 'On every beat your armour strikes the three ghosts nearest you'], giant: ['Ten Thousand Feet', 'Every single shape brings the giant’s hand down'], judge: ['Judgement', 'Every bolt you dodge, heaven punishes a captain for you'], tame: ['It Listens to You', 'The lightning stops coming for you. It strikes the thickest crowd near you instead'] }
    ],
    /* what grows out there */
    gem: [{ lingzhi: '千年灵芝', peach: '蟠桃', lotus: '雪莲', ginseng: '参娃', feather: '凤羽', star: '星髓' }, { lingzhi: 'Lingzhi', peach: 'Peach of Ages', lotus: 'Snow Lotus', ginseng: 'Walking Ginseng', feather: 'Phoenix Feather', star: 'Star Marrow' }],
    gotGem: ['找到{n}', '{n}'],
    /* the manuals. {a} and {b} are what it does at the rank you found */
    bookT: [['捡到一本功法', '捡到一本魔功'], ['You found a manual', 'You found a forbidden manual']], ranks: [['黄阶', '玄阶', '地阶', '天阶', '元阶'], ['Yellow', 'Dark', 'Earth', 'Heaven', 'Origin']], grades: [['下品', '中品', '上品'], ['low', 'middle', 'high']], rank1: ['黄玄地天元', 'YDEHO'],
    study: ['修炼', 'Study it'], skip: ['不修炼', 'Leave it'], studyUp: ['你练过{n}的，这本更好', 'You know it at {n}. This one is better'], darkQ: ['练了就入魔道：来杀你的换成正道修士，寿元拿得更多，每场天劫多三重，没有回头路。', 'Study it and you walk the dark path: the righteous come for you instead of ghosts, you win back more years, every tribulation is three folds longer, and there is no way back.'], darkS: ['你已经在魔道上了', 'You are on the dark path already'],
    fell: ['你入了魔', 'You have fallen'], fell2: ['满天正道，都是冲你来的', 'All the righteous under heaven are coming for you'], learnt: ['练成「{n}」', 'You learned {n}'],
    book: {
      body: ['金', '不坏金身', '受的伤少 {a}%', 'Golden Body', 'You take {a}% less harm'], devour: ['霞', '吞霞诀', '劈鬼拿回的寿元多 {a}%', 'Drinking the Dawn', 'Ghosts give back {a}% more years'], step: ['云', '踏云步', '飞得快 {a}%，出招恢复快 {b}%', 'Cloud Steps', 'Fly {a}% faster, and your skills return {b}% sooner'],
      swords: ['剑', '万剑诀', '每 {b} 秒，{a} 把飞剑自己去找鬼', 'Ten Thousand Swords', 'Every {b} seconds, {a} flying swords find a ghost each'], thunder: ['引', '引雷诀', '每躲开一道雷，再落 {a} 道替你劈鬼', 'Calling Thunder', 'Every bolt you dodge, {a} more fall on ghosts'], frost: ['冰', '玄冰诀', '靠近你的鬼，慢 {a}%', 'Black Ice', 'Ghosts near you are {a}% slower'],
      long: ['寿', '长生诀', '寿元烧得慢 {a}%', 'Long Life', 'Your years burn {a}% slower'], insight: ['道', '悟道经', '修为多得 {a}%', 'Seeing the Way', 'Every ghost counts for {a}% more'], quake: ['印', '镇岳印', '每 {b} 秒，一方大印砸向最密的那群鬼', 'Mountain Seal', 'Every {b} seconds a great seal falls on the thickest crowd'],
      blood: ['血', '血海经', '寿元多拿 {a}%，自己也烧得快 {b}%', 'Sea of Blood', 'Win back {a}% more years, and burn {b}% faster'], banner: ['幡', '招魂幡', '{a} 条怨魂绕着你转，谁靠近咬谁', 'Soul Banner', '{a} wraiths circle you and bite whoever comes close'], bone: ['焰', '化骨焰', '死在你手里的，有 {a}% 会炸成黑火', 'Bone Fire', '{a}% of those you kill go up in black fire'], defy: ['逆', '逆天录', '渡劫时把雷打回去，多破 {a} 重', 'Defying Heaven', 'Throw a bolt back and break {a} more folds']
    },
    t_snip: ['痕被剪断了', 'Your line was cut'], t_snip2: ['带剪刀的鬼冲过旧痕，前面那段就没了。圈合上了就剪不断', 'Ghosts with shears cut the old part of your line. A closed ring can’t be cut'],

    /* insight */
    pickT: ['悟', 'Insight'], pickS: ['选一样', 'Choose one'],
    up: {
      net: ['收', '收阵', '圈外两步的鬼也被拽进来，往中间挤', 'Drawstring', 'Ghosts just outside the ring are dragged in and squeezed together'], after: ['回', '回雷', '圈过的地方，下一拍再落一道雷', 'Echo', 'The ring is struck again a beat later'], crush: ['合', '合剑', '自己把圈接上的一瞬，圈里先挨一剑', 'Snap Shut', 'Close a ring yourself and swords cut everything inside at once'],
      branch: ['枝', '多枝', '每个急弯多劈 2 个', 'More Branches', 'Each hard turn strikes 2 more ghosts'], coil: ['借', '借力', '急转后冲得更快，一瞬间碰鬼不疼', 'Slingshot', 'A hard turn flings you faster, and for a moment nothing can touch you'], seed: ['埋', '埋雷', '急弯的地方留一颗雷，谁踩谁炸', 'Buried Thunder', 'Every hard turn leaves a charge in the ground for whoever steps on it'],
      pierce: ['长', '长枪', '射得更远，也更宽', 'Long Lance', 'The lance reaches farther and hits wider'], tri: ['叉', '分叉', '多射两道，往两边散开', 'Trident', 'Two more lances, fanned out to the sides'], back: ['回', '回马枪', '起步的地方，往后也射一道', 'Parting Shot', 'Another lance fires backwards from where your run began'],
      tide: ['吸', '漩涡', '8 字一成，周围的鬼就被吸过来，炸得也更宽', 'Whirlpool', 'Finish an eight and it drags ghosts in. The blast is wider too'], bloom: ['花', '落花', '炸完再落 4 道雷，各找各的鬼', 'Falling Petals', 'After the blast, 4 more bolts each find a ghost'], combo: ['连', '连笔', '一笔多招时，寿元再多拿一半', 'Ligature', 'Land several shapes in one stroke and get back even more years'],
      wind: ['风', '御风', '飞得更快', 'Tailwind', 'You fly faster'], live: ['电', '雷身', '险闪后，带电撞鬼更久', 'Live Wire', 'After a close dodge, ram ghosts for longer'], eat: ['噬', '夺寿', '劈鬼拿回的寿元更多', 'Reaper', 'Ghosts give back more years'],
      ward: ['符', '替身符', '每 12 秒替你挡一下', 'Paper Double', 'Takes one hit for you every 12 seconds'],
      cut: ['刃', '带刃', '闪过去的地方，鬼都挨一剑', 'Edge', 'Your dash cuts everything it passes through'], relay: ['接', '连环剑', '飞剑能多接一趟，回手也更快', 'Relay', 'Catch the sword one more time, and it’s ready again sooner'],
      decoy: ['爆', '影爆', '影子散掉时炸开，还能多骗鬼一会儿', 'Last Laugh', 'Your shadow fools them for longer, and blows up when it goes'], quick: ['速', '速换', '换影恢复得快三成', 'Quick Change', 'Swap is ready again 30% sooner'],
      gong: ['震', '洪钟', '扣钟弹得更远，也更疼', 'Louder', 'The bell throws them farther and hits harder'], shell: ['罩', '厚钟', '金钟罩多撑一秒', 'Thick Bronze', 'The Great Bell lasts a second longer'],
      drift: ['散', '漫天花', '花瓣散得更久，沾到的鬼会枯住', 'Drift', 'You stay scattered longer, and ghosts you pass through wither'], nectar: ['蜜', '甘露', '采到的寿元多四分之一，恢复也更快', 'Nectar', 'Harvest gives a quarter more years and is ready sooner'],
      third: ['三', '三连闪', '能接连闪三次', 'Triple Step', 'Three dashes in a row'], fang: ['牙', '血牙', '血影更宽、更狠，拿回的寿元也更多', 'Fangs', 'Blood Rush is wider, hits harder and drinks more'], legion: ['众', '魔众', '血河流得更久，小弟多两个', 'Legion', 'The river runs longer, and two more serve you'],
      cheap: ['熟', '熟客', '引雷少花四成寿元，雷也劈得更宽', 'Regular', 'Beckon costs 40% less, and every bolt hits wider'],
      pearl: ['丹', '大丹', '雷丹炸得更宽、更疼，余雷多落一道', 'Bigger Pearl', 'The pearl blasts wider and harder, with one more bolt to follow'], soul: ['婴', '婴长成', '元婴的痕更长，杀出去更疼', 'Growing Twin', 'The twin’s line is longer, and it hits harder'], field: ['域', '广域', '法域更大、更久，雷落在里面，拿回的寿元更多', 'Wider Ground', 'Your ground is bigger, lasts longer, and bolts that land there win back more years'],
      rift: ['渊', '大裂隙', '裂隙吸得更远，合上时更疼', 'Deeper Rift', 'The rift pulls from farther away and closes harder'], titan: ['相', '法相金身', '法相来得更勤，巴掌也更大', 'Golden Giant', 'The giant comes more often, and its hand is bigger']
    },

    /* on the title, one word each */
    word: { ring: ['圈住', 'cage'], fork: ['分叉', 'fork'], lance: ['射穿', 'lance'], eight: ['炸开', 'blast'] },
    /* the four shapes: name, what you fly, what it does */
    shape: {
      ring: ['画地为牢', '绕一圈', '圈里的全挨劈', 'Cage', 'Fly a ring', 'Everything inside is struck'], fork: ['节外生枝', '急转两下', '每个弯，雷都分叉', 'Fork', 'Turn hard twice', 'Lightning branches off at each turn'],
      lance: ['一往无前', '直冲一段', '你闪开，雷接着往前射穿', 'Lance', 'Fly dead straight', 'You dodge, the bolt keeps going'], eight: ['七零八落', '飞个 8 字', '交叉的地方炸开', 'Scatter', 'Fly an eight', 'It blows up where you crossed']
    },

    /* out of years */
    lastT: ['寿元尽了', 'Out of years'], lastS: ['来世的你，还有一整辈子', 'Your next self still has a whole life'], borrow: ['借 {n} 年', 'Borrow {n} years'], borrowS: ['来世少活 15 年，天雷更急', 'Your next life starts 15 years shorter, under a faster sky'], borrowN: ['第 {a} 次，最多 {b} 次', '{a} of {b}'], letgo: ['不借了', 'Let it end'], letgoS: ['这一世，到此为止', 'This life stops here'], noMore: ['来世也借空了', 'There is nothing left to borrow'],

    /* between lives */
    overT: ['这一世，你画成了这样', 'This is the life you drew'], sKills: ['劈散的鬼', 'Ghosts struck'], sBest: ['一道雷最多', 'Most in one bolt'], sMost: ['一笔最多', 'Shapes at once'], mostN: ['{n} 招', '{n}'], sFlow: ['最长连躲', 'Longest streak'], sRealm: ['修到', 'Reached'], done: ['白日飞升', 'Ascended'], sDebt: ['欠来世', 'Owed'], debtN: ['{n} 年', (p) => pl(p.n, 'year', 'years')],
    /* the end: why it was you all along */
    endT: ['天雷为什么只劈你？', 'Why does lightning only strike you?'],
    end: [['雷要有路，才落得下来。', '这世上只有你，飞过的地方会留下路。', '你把它一路画到了天上。'], ['Lightning needs a path to fall along.', 'You are the only one who leaves one behind.', 'And you drew it all the way to heaven.']],
    endD: [['正道说，天雷是来杀你的。', '你把它一口吞了。', '从今往后，天上地下，雷只听魔道之主的。'], ['The righteous said the lightning would be the end of you.', 'You swallowed it whole.', 'From now on, above and below, it answers to the Lord of the Dark Path.']], endDT: ['天雷，归你了', 'The lightning is yours'], doneD: ['魔道之主', 'Lord of the Dark Path'], egg: ['还有另一个结局，写在某本功法里。', 'There is another ending. It’s written in one of the manuals.'], egg2: ['隐藏结局：魔道之主', 'Hidden ending: Lord of the Dark Path'],
    from: ['从哪一界开始', 'Start from'], sWorld: ['练过的功法', 'Manuals studied'],
    endOwe: ['欠来世的 {n}不用还了。没有来世了。', 'You still owe your next life {n}. There won’t be one.'], theEnd: ['全剧终', 'The End'], endGo: ['回到开头', 'Back to the start'],
    takeT: ['下一世，带上什么？', 'What do you take with you?'], k_art: ['功法', 'Technique'], k_past: ['前世的自己', 'Your past self'], k_pastS: ['它在你身边把这一世再飞一遍，留下的痕一样引雷', 'It flies this life again at your side, and its trail carries lightning too'], k_years: ['二十年阳寿', 'Twenty years'], k_yearsS: ['来世开局多活二十年', 'Start the next life with twenty more'],
    lives: [
      ['天雷只劈你。没人知道为什么。', 'Lightning only strikes you. Nobody knows why.'], ['你又睁开眼。雷还认得你。', 'You open your eyes again. The lightning remembers you.'], ['你捡到一本账。第一页是你的名字，墨还没干。', 'You find a ledger. Your name is on the first page, and the ink is still wet.'],
      ['账上的字迹，和你的一模一样。', 'The handwriting in the ledger is yours.'], ['天没有选中你。它是来收账的。', 'Heaven didn’t choose you. It came to collect.'], ['每借一年，就有一道雷记住来世的你。', 'For every year you borrow, a bolt learns your next name.']
    ],
    noGL: ['这个浏览器打不开 3D 画面。换新版 Chrome、Edge、Safari 或 Firefox 试试。', 'This browser can’t show the game’s 3D view. Please try a recent Chrome, Edge, Safari or Firefox.']
  };
  N.T = T;
  /** On the dark path it's people who come for you, and every line that says ghost has to say so. */
  const SWAP = [[/鬼将/g, '长老'], [/鬼/g, '修士'], [/\bghosts\b/g, 'cultivators'], [/\bGhosts\b/g, 'Cultivators'], [/\bghost\b/g, 'cultivator'], [/\ba captain\b/g, 'an elder'], [/\bcaptain\b/g, 'elder'], [/\bcaptains\b/g, 'elders'], [/\bCaptains\b/g, 'Elders']];
  N.dark = false; const dye = (x) => (N.dark && typeof x === 'string' ? SWAP.reduce((a, [q, r]) => a.replace(q, r), x) : x);
  /** Years get big. 12,500 is 1.25 of a unit that Chinese and English don't share. */
  N.big = (n) => { const U = N.lang === 'zh' ? [[1e8, '亿'], [1e4, '万']] : [[1e9, 'B'], [1e6, 'M'], [1e4, 'K', 1e3]]; for (const [m, u, by] of U) if (n >= m) { const v = n / (by || m); return (v >= 100 ? Math.round(v) : v >= 10 ? Math.floor(v * 10) / 10 : Math.floor(v * 100) / 100) + u; } return String(Math.round(n)); };
  function pick(v, p) { return dye(raw(v, p)); }
  function raw(v, p) { if (v === undefined) return ''; let x = Array.isArray(v) ? v[N.lang === 'zh' ? 0 : 1] : v; if (typeof x === 'function') x = x(p || {}); return typeof x === 'string' ? x.replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? p[k] : m)) : x; }
  N.s = (k, p) => pick(T[k], p);
  /** Same, for lines that depend on what the player is holding. */
  N.sBy = (k, dev) => pick(T[k][dev] || T[k].keys);
  /** A manual, at the rank you found it. */
  N.rankText = (r) => { const i = N.lang === 'zh' ? 0 : 1, a = T.ranks[i][Math.floor(r / 3)], b = T.grades[i][r % 3]; return i ? a + ' rank, ' + b + ' grade' : a + b; };
  N.bookText = (id, rank) => { const u = T.book[id], q = rank / 14, m = (a, b) => a + (b - a) * q, pc = (a, b) => Math.round(m(a, b) * 100), F = { body: [pc(0.12, 0.5)], devour: [pc(0.15, 0.7)], step: [pc(0.04, 0.14), pc(0.08, 0.3)], swords: [Math.round(m(1, 6)), Math.round((2.6 - 1.3 * q) * 10) / 10], thunder: [Math.round(m(1, 6))], frost: [pc(0.35, 0.65)], long: [pc(0.15, 0.55)], insight: [pc(0.1, 0.45)], quake: [0, Math.round((5 - 2 * q) * 10) / 10], blood: [pc(0.35, 1.1), pc(0.2, 0.35)], banner: [Math.round(m(3, 12))], bone: [pc(0.18, 0.55)], defy: [1 + Math.floor(rank / 7)] }[id] || [0], zh = N.lang === 'zh'; return { g: u[0], n: zh ? u[1] : u[3], d: pick(zh ? u[2] : u[4], 0).replace('{a}', F[0]).replace('{b}', F[1]), r: N.rankText(rank), t: Math.floor(rank / 3) }; };
  N.shapeText = (k) => { const u = T.shape[k]; return N.lang === 'zh' ? { n: u[0], f: u[1], d: dye(u[2]) } : { n: u[3], f: u[4], d: dye(u[5]) }; };
  /** The shapes as line drawings, for buttons, cards and signs at the edge of the screen. */
  const LINE = { ring: '<circle cx="12" cy="12" r="7.6"/>', fork: '<path d="M5.4 5H18.6L5.4 19H18.6"/>', lance: '<path d="M12 21.2V3.4M6.6 8.8L12 3.2l5.4 5.6"/>', eight: '<circle cx="12" cy="7.5" r="4.2"/><circle cx="12" cy="16.5" r="4.8"/>' };
  /** The six of them, and a drawing for each of their two keys. */
  N.heroText = (id) => { const u = T.hero[id], i = N.lang === 'zh' ? 0 : 1, o = { g: u.g }; Object.keys(u).forEach((k) => { if (k !== 'g') o[k] = dye(u[k][i]); }); return o; };
  const KEYART = {
    sword: ['<path d="M3 8h6M2 12h8M4 16h5M13 5.5l7 6.500-7 6.500"/>', '<path d="M4 20C3.500 10 9 5 19 5M14 1.800 19.300 5 15.600 9.800M8.500 20c0-5 2.500-8 7.500-8.600"/>'], shade: ['<circle cx="8" cy="6.500" r="3"/><path d="M3.200 19.500c0-5.500 1.900-8 4.800-8s4.800 2.500 4.800 8"/><path d="M15.500 5.200a2.600 2.600 0 0 1 2.300 4.600M17 12.500c2.300.5 3.700 2.800 3.700 7" stroke-dasharray="1.500 3.600"/>', '<path d="M4 8h15M14.500 3.500 19 8l-4.500 4.500M20 16H5M9.500 11.500 5 16l4.500 4.500"/>'],
    bell: ['<path d="M5.500 17.500c1.500-2 1.500-4 1.500-7a5 5 0 0 1 10 0c0 3 0 5 1.500 7zM12 5.500V3M10 20.800h4"/>', '<path d="M2.800 19.500C2.800 10 7 4.500 12 4.500s9.200 5.500 9.200 15zM12 4.500V2.200"/><circle cx="12" cy="12.300" r="1.900"/><path d="M8.800 19.500c0-3 1.200-4.400 3.200-4.400s3.200 1.400 3.200 4.400"/>'], bloom: ['<path d="M12 11.500c-2.600-2.700-2.600-6.200 0-8.700 2.600 2.500 2.600 6 0 8.700zM11.300 12c-3.600.9-6.700-.8-7.800-4.200 3.400-1 6.700.7 7.800 4.200zM12.700 12c3.600.9 6.700-.8 7.800-4.200-3.400-1-6.700.7-7.800 4.200zM11.600 13c.3 3.700-1.900 6.500-5.500 6.900-.4-3.600 1.900-6.400 5.500-6.900zM12.400 13c-.3 3.700 1.900 6.500 5.500 6.900.4-3.600-1.900-6.400-5.500-6.900z"/>', '<path d="M12 3c4 5 6.200 8.200 6.200 11.300a6.200 6.200 0 0 1-12.400 0C5.800 11.200 8 8 12 3zM12 11v6M9 14h6"/>'],
    storm: ['<path d="M4 5.500l6 6.500-6 6.500M12.500 5.500l6 6.500-6 6.500"/>', '<path d="M13.200 2 5 13.500h6L9.600 22 19 9.800h-6.600z"/>'],
    fiend: ['<path d="M3 7.500c5-1 11 .5 18 4.500-7 4-13 5.500-18 4.500 2.800-1.600 4.200-3 4.200-4.500S5.800 9.100 3 7.500zM9.500 3.500 13 6M9.500 20.500 13 18"/>', '<path d="M2.500 8.500c2.400-2.400 4.400-2.400 6.400 0s4 2.400 6.300 0 4.200-2.400 6.300 0M2.500 14c2.400-2.400 4.400-2.400 6.400 0s4 2.400 6.300 0 4.200-2.400 6.300 0M7 20.500c2-2 3.500-2 5 0s3.200 2 5 0M12 1.500c1.300 1.600 1.300 2.800 0 3.600-1.300-.8-1.300-2 0-3.600z"/>']
  };
  const GEM = { lingzhi: '<path d="M2.500 11.500C3 6.500 7 4 12 4s9 2.500 9.500 7.500c-3 1.600-6 2-9.500 2s-6.500-.4-9.500-2zM10.300 13.500c.6 2.700.2 4.700-1.300 7M13.700 13.500c-.6 2.700 0 4.700 1 7M7 9.500c1.500-1.600 3-2.300 5-2.300"/>', peach: '<path d="M12 7.500C9.500 4.800 4 6.500 4 12c0 5 4.500 8.500 8 9.500 3.500-1 8-4.500 8-9.500 0-5.500-5.500-7.200-8-4.500zM12 7.500c-.8 3-.6 5.500.8 8M12 7.500c0-2.500 1-4 3.500-5"/>', lotus: '<path d="M12 4c3 3.500 3 9 0 13-3-4-3-9.500 0-13zM12 17c-5 .5-8.500-3-9.500-8 4 0 7.500 2.500 9.500 8zM12 17c5 .5 8.500-3 9.500-8-4 0-7.500 2.500-9.500 8zM5 20.500h14"/>', ginseng: '<path d="M12 7c3 0 4.200 2 4 5-.2 2.600-1 4.500-1.600 9.500M12 7c-3 0-4.200 2-4 5 .2 2.600 1 4.500 1.600 9.500M8.200 11.500 3.500 14.500M15.800 11.500l4.700 3M12 7V4M12 4C10.500 2 8.500 2 7 3M12 4c1.500-2 3.500-2 5-1M12 17v4"/>', feather: '<path d="M4 21C7 13 11 7.500 20.500 3c.5 7-3 13.500-11.500 14.500M9 17.500 7 15.500M12.500 11.500 16 12M10 14.500l4 .8"/>', star: '<path d="M12 2.500 14.300 9.700 21.500 12 14.300 14.300 12 21.500 9.700 14.300 2.500 12 9.700 9.700z"/>' };
  N.gemArt = (k) => '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">' + GEM[k] + '</svg>';
  N.bookArt = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M5 3.500h12.500a1.500 1.500 0 0 1 1.500 1.500v15.500H6.500A1.500 1.500 0 0 1 5 19zM8.500 3.500v17M12 8h4M12 11.500h4"/></svg>';
  N.keyArt = (id, k) => '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">' + KEYART[id][k === 'j' ? 0 : 1] + '</svg>';
  N.icon = (k) => '<svg viewBox="0 0 24 24" class="ic ' + k + '" aria-hidden="true">' + LINE[k] + '</svg>';
  N.upText = (id) => { const u = T.up[id]; return N.lang === 'zh' ? { g: u[0], n: u[1], d: dye(u[2]) } : { g: u[0], n: u[3], d: dye(u[4]) }; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
