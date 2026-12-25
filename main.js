/**
 * ファミちくわスタジアム'27 〜クロス集計＆仮説検定＆モデル化で日本一！〜
 * Pure Vanilla JS / 合字なし / 生LaTeXなし / 防衛的DOM操作
 */
(() => {
    'use strict';

    const PASSCODE = 'クロス集計で傾向を見抜きp値5パーセント未満で偶然を棄却ちく';
    const sound = window.LegoSoundEngine ? new window.LegoSoundEngine() : null;

    // 試合状態
    const state = {
        screen: 'title',
        inning: 1,
        homeScore: 0,
        awayScore: 0,
        pts: 0,
        balls: 0,
        strikes: 0,
        outs: 0,
        guideOn: true,
        coachMood: 'normal',
        tick: 0,
        ballAnim: 0, // 0=idle, >0=hit animation
        inn1: { mode: 'simple', simpsonOk: false, blankOk: false },
        inn2: { picked: new Set(), modelOk: false, simDone: false },
        inn3: { curCase: 'A', alpha: 5, boundaryOk: false, mcDone: { A: false, B: false }, judged: { A: false, B: false }, mcHistory: { A: [], B: [] }, lastDist: null, lastRate: null },
        inn4: { answers: {}, order: {}, eliminated: {}, retryOnlyWrong: false, wrongIds: [] },
    };

    // 厳密二項分布 n=10, p=0.25 (%)
    const BINOM_THEORY_PCT = [5.63, 18.77, 28.16, 25.03, 14.60, 5.84, 1.62, 0.31, 0.04, 0.00, 0.00];
    const HYP_CASES = {
        A: { label: 'Case A', desc: '新ちくわバットで10打席中 <strong>6安打</strong>！これは偶然か？', kObs: 6, theoryP: 1.97, answer: 'reject' },
        B: { label: 'Case B', desc: '普通バットで10打席中 <strong>4安打</strong>！これは偶然か？', kObs: 4, theoryP: 22.41, answer: 'keep' },
    };

    // 2回表：モデル化要素カード
    const FACTORS = [
        { id: 'rate', label: '過去の打率', need: true },
        { id: 'rand', label: '乱数 (0≦r＜1)', need: true },
        { id: 'rule', label: '出塁判定ルール', need: true },
        { id: 'shoe', label: '靴ひもの色', need: false },
        { id: 'dinner', label: '昨日の晩ごはん', need: false },
        { id: 'cheer', label: '応援メガホン色', need: false },
    ];

    // 4回表：共通テスト実戦演習（全6問・過去問DB根拠）
    const QUIZZES = [
        {
            id: 1,
            tag: 'クロス集計・逆算',
            noShuffle: true,
            text: 'ある大会の決勝進出16チームについて、反則回数で3区分したクロス集計表で「Q1未満＝5」「Q3超え＝3」のとき、中央の「Q1以上Q3以下（計16）」に入る数はどれか。',
            opts: ['6', '8', '9', '11'],
            ans: 1,
            guideHint: '同じ行の左・中央・右の3つのマスを足すと右端の合計「16」になるよ！引き算してみよう。',
            elimReasons: {
                '6': '5 + 6 + 3 = 14 になって合計16に2つ足りないよ！',
                '9': '5 + 9 + 3 = 17 になって合計16を1つ超えちゃうよ！',
                '11': 'Q1未満(5)だけ引いた数だよ。Q3超え(3)も忘れずに引こう！'
            },
            exp: '行の合計が16なので 16 - 5 - 3 = 8。クロス集計表は縦横の合計関係から空欄を逆算できます。'
        },
        {
            id: 2,
            tag: 'シンプソンのパラドックス',
            text: '対右投手でも対左投手でも選手Bの方が高打率なのに、通算（単純集計）だけ選手Aが高くなる現象を何というか。また対策として最も適切なものはどれか。',
            opts: [
                '層別化による錯覚：単純集計だけで判断する',
                'シンプソンのパラドックス：条件別に集計する',
                '丸め誤差による逆転：小数第4位まで丸めて見る',
                '外れ値の混入：両選手の全データを削除する'
            ],
            ans: 1,
            guideHint: '「全体と条件別で結果が逆転する現象」の名前と、分母の偏りを見抜くための集計方法を選ぼう！',
            elimReasons: {
                '層別化による錯覚：単純集計だけで判断する': '逆だよ！単純集計だけを見ると逆転に騙されちゃうから、条件別に分けるのが正解！',
                '丸め誤差による逆転：小数第4位まで丸めて見る': '桁の丸めではなく、分母（打数）の偏りによって起きる現象だよ。',
                '外れ値の混入：両選手の全データを削除する': '全データを消したら分析できなくなっちゃうよ！'
            },
            exp: '全体の打数バランス（分母の偏り）で逆転が起きる現象です。背景条件で層別したクロス集計が必須です。',
            miniLab: { type: 'simpson' },
            conceptCard: {
                img: './card_simpson.jpg',
                title: '⚾ 1コマ図解：全体と条件別で順位が逆転！',
                caption: '1枚の大きなボード（全体）ではピンク勝ちでも、条件で2つに分けると両方ともシアン勝ち！分母の偏りを見抜こう！'
            }
        },
        {
            id: 3,
            tag: 'モデル化・単純化',
            text: '現実の現象をシミュレーションするための「モデル化」の説明として最も適切なものはどれか。',
            opts: [
                '関係のない細部まで100%完全に再現すべきであり誤差は許されない',
                '現象の細部をすべて式に入れ、誤差が完全にゼロのモデルを作るべきだ',
                '本質に関係する要素を抜き出し単純化するため、現実との誤差が生じる',
                '観測データ数を減らすほど、現実との一致度は必ず高くなっていく'
            ],
            ans: 2,
            guideHint: '現実のすべてを完璧に入れることは可能かな？「単純化するから何が起きるか」を考えよう！',
            elimReasons: {
                '関係のない細部まで100%完全に再現すべきであり誤差は許されない': '細部まで全部入れると複雑すぎて使えないし、誤差をゼロにはできないよ。',
                '現象の細部をすべて式に入れ、誤差が完全にゼロのモデルを作るべきだ': 'モデル化はあえて不要な要素を捨てる作業なので誤差ゼロは非現実的だよ。',
                '観測データ数を減らすほど、現実との一致度は必ず高くなっていく': 'データ数を減らすと逆に偶然のブレが大きくなり一致しにくくなるよ。'
            },
            exp: '進研模試定番の引っかけ！「単純化＝誤差ゼロ」ではなく、理解しやすい本質を抜き出す過程で必ず誤差が生じます。'
        },
        {
            id: 4,
            tag: '乱数の対応づけ',
            text: '0以上1未満の一様乱数 r を用いて、打率 0.30（30%）の選手をシミュレーションする正しい判定条件はどれか。',
            opts: [
                'r ＜ 0.30 のときヒットにする',
                'r ＞ 0.30 のときヒットにする',
                'r ＝ 0.30 のときだけヒットする',
                'r ＜ 30 のときヒットと判定する'
            ],
            ans: 0,
            guideHint: '乱数 r は「0 から 1 の間」の数直線上に出るよ。幅が 0.30 になる区間はどれかな？',
            elimReasons: {
                'r ＞ 0.30 のときヒットにする': '0.30〜1.00 の幅は約0.70（70%）になっちゃうよ！打率が逆転してるよ。',
                'r ＝ 0.30 のときだけヒットする': '連続する小数でぴったり0.30になる確率はほぼ0%だよ。',
                'r ＜ 30 のときヒットと判定する': 'r は 0〜1 未満なので、30未満は100%ヒットになっちゃうよ！'
            },
            exp: '0≦r＜1 の幅は1.0。区間 0≦r＜0.30 の幅がちょうど0.30なので確率30%を表せます。'
        },
        {
            id: 5,
            tag: '仮説検定・有意水準5%',
            text: '「新バットの打率は従来(0.25)と変わらない」という帰無仮説のもとで、今回の結果以上に極端な結果が起きる確率（p値）が 1.97% だった。有意水準5%での結論はどれか。',
            opts: [
                '5%未満のため棄却し、偶然とは言いにくい',
                '5%未満のため、新バットは必ず100%向上する',
                '2%付近のため、帰無仮説を棄却できない結論',
                '結果を見た後に有意水準を自由に変えるべきだ'
            ],
            ans: 0,
            guideHint: 'p値（1.97%）と有意水準（5%）の大小を比べよう。また「100%絶対」という言い切りは罠だよ！',
            elimReasons: {
                '5%未満のため、新バットは必ず100%向上する': '統計的検定で「必ず100%」とは絶対に断定できないよ（第1種の過誤の可能性あり）。',
                '2%付近のため、帰無仮説を棄却できない結論': '1.97% は 5% より明確に小さいので「棄却する」側だよ！',
                '結果を見た後に有意水準を自由に変えるべきだ': '有意水準は必ず検定前に決めるルール！後出し変更はNGだよ。'
            },
            exp: 'p値（1.97%）＜ 有意水準（5%）なので帰無仮説を棄却します。ただし「100%絶対」とは断定できません。',
            conceptCard: {
                img: './card_hyp_judge.svg',
                title: '⚖️ 1コマ図解：p値 < 5% ならハンマーで棄却！',
                caption: '帰無仮説のもとで「5%未満のレア事件」が起きたら「偶然とは言いにくい」と判断するよ！（でも100%絶対ではない）'
            }
        },
        {
            id: 6,
            tag: '仮説検定の正しい解釈',
            text: '有意水準5%の仮説検定で p値 = 22.4% となり「帰無仮説を棄却できない」という結果になった。最も適切な解釈はどれか。',
            opts: [
                '効果が絶対にゼロであると完全に証明された',
                '偶然の範囲内とも言え、差があるとは言えない',
                'データに誤りがあり必ず全てやり直す必要がある',
                '有意水準を30%へ引き上げて再判定すればよい'
            ],
            ans: 1,
            guideHint: '「有罪の証拠が足りなかった＝無罪の証明ではない」と同じ！言い過ぎの選択肢を外そう。',
            elimReasons: {
                '効果が絶対にゼロであると完全に証明された': '「棄却できない」は効果ゼロの完全証明にはならないよ！ここが最頻出ワナ。',
                'データに誤りがあり必ず全てやり直す必要がある': '棄却できない＝データのミスとは限らないよ。',
                '有意水準を30%へ引き上げて再判定すればよい': '結果を見てから有意水準を動かすのは統計のルール違反だよ！'
            },
            exp: '「棄却できない」は「効果ゼロの証明」ではなく、「差があると言えるだけの強い証拠が足りなかった」という意味です。',
            conceptCard: {
                img: './card_hyp_judge.svg',
                title: '⚖️ 1コマ図解：p値 ≧ 5% は「証拠不足でハンマー保留」',
                caption: '「棄却できない」＝「効果ゼロが証明された」ではないのが共通テスト最頻出ワナだよ！'
            }
        }
    ];
    window.LEGO_QUIZ_DATA = QUIZZES;

    // 虎の巻モーダル（全3タブ専用SVG図解付）
    const toraModal = window.LegoUI ? window.LegoUI.createToraModal({
        modalId: 'modal-tora',
        title: '📘 虎の巻：第6章 クロス集計＆モデル化＆仮説検定',
        soundEngine: sound,
        tabs: [
            {
                label: '1. クロス集計',
                html: `<div class="lego-concept-card" style="margin-top:0;margin-bottom:8px;"><img src="./card_simpson.jpg" alt="シンプソンのパラドックス" loading="lazy"><div class="lego-concept-meta"><h5>⚾ 1コマ攻略：全体と条件別で順位が逆転！</h5><p>分母の偏りに騙されず、背景条件で層別したクロス集計で判断しよう！</p></div></div><svg viewBox="0 0 520 124" role="img" aria-label="単純集計とクロス集計の逆転図" style="width:100%;max-width:520px;height:auto;display:block;margin:4px auto 8px;background:#0B1224;border-radius:8px;">
                    <text x="14" y="20" font-size="11.5" font-weight="900" fill="#FDE68A">単純集計（全体）→ A勝ち</text>
                    <text x="14" y="42" font-size="11" fill="#E2E8F0">選手A</text><rect x="60" y="30" width="150" height="14" rx="3" fill="#EF4444"/><text x="216" y="42" font-size="11" font-weight="800" fill="#FCA5A5">.300</text>
                    <text x="14" y="62" font-size="11" fill="#E2E8F0">選手B</text><rect x="60" y="50" width="130" height="14" rx="3" fill="#22D3EE"/><text x="196" y="62" font-size="11" font-weight="800" fill="#BAE6FD">.260</text>
                    <line x1="262" y1="12" x2="262" y2="112" stroke="#475569" stroke-dasharray="4 3"/>
                    <text x="276" y="20" font-size="11.5" font-weight="900" fill="#86EFAC">クロス集計（条件別）→ 両方B勝ち!</text>
                    <text x="276" y="44" font-size="10.5" fill="#E2E8F0">対右</text><rect x="312" y="33" width="96" height="9" rx="2" fill="#EF4444"/><text x="414" y="41" font-size="10" fill="#FCA5A5">A.350</text><rect x="312" y="44" width="110" height="9" rx="2" fill="#22C55E"/><text x="428" y="52" font-size="10" font-weight="800" fill="#86EFAC">B.400</text>
                    <text x="276" y="80" font-size="10.5" fill="#E2E8F0">対左</text><rect x="312" y="69" width="28" height="9" rx="2" fill="#EF4444"/><text x="346" y="77" font-size="10" fill="#FCA5A5">A.100</text><rect x="312" y="80" width="64" height="9" rx="2" fill="#22C55E"/><text x="382" y="88" font-size="10" font-weight="800" fill="#86EFAC">B.225</text>
                    <rect x="14" y="82" width="234" height="30" rx="6" fill="#1E293B" stroke="#FACC15" stroke-width="1.2"/>
                    <text x="131" y="101" font-size="10.5" font-weight="800" fill="#FEF08A" text-anchor="middle">シンプソンのパラドックスに注意！</text>
                </svg><ul><li><strong>単純集計</strong>：1項目ごとの合計・割合だけを見る。</li><li><strong>クロス集計</strong>：2つ以上の属性をかけ合わせて関係を見る。</li></ul>`
            },
            {
                label: '2. モデル＆乱数',
                html: `<svg viewBox="0 0 520 132" role="img" aria-label="モデル化と乱数区間図" style="width:100%;max-width:520px;height:auto;display:block;margin:4px auto 8px;background:#0B1224;border-radius:8px;">
                    <rect x="14" y="14" width="106" height="44" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/>
                    <text x="67" y="34" font-size="11.5" font-weight="900" fill="#FFF" text-anchor="middle">現実の現象</text><text x="67" y="49" font-size="9.5" fill="#94A3B8" text-anchor="middle">複雑・誤差要因多</text>
                    <polygon points="126,36 142,30 142,42" fill="#FACC15" transform="rotate(180 134 36)"/>
                    <rect x="148" y="14" width="106" height="44" rx="8" fill="#0A145A" stroke="#FACC15" stroke-width="1.8"/>
                    <text x="201" y="34" font-size="11.5" font-weight="900" fill="#FEF08A" text-anchor="middle">単純化</text><text x="201" y="49" font-size="9.5" fill="#BAE6FD" text-anchor="middle">本質だけ抽出</text>
                    <polygon points="260,36 276,30 276,42" fill="#22C55E" transform="rotate(180 268 36)"/>
                    <rect x="282" y="14" width="104" height="44" rx="8" fill="#064E3B" stroke="#22C55E" stroke-width="1.8"/>
                    <text x="334" y="34" font-size="11.5" font-weight="900" fill="#86EFAC" text-anchor="middle">モデル</text><text x="334" y="49" font-size="9.5" fill="#CBD5E1" text-anchor="middle">誤差は必ず生じる</text>
                    <polygon points="392,36 408,30 408,42" fill="#F472B6" transform="rotate(180 400 36)"/>
                    <rect x="414" y="14" width="92" height="44" rx="8" fill="#4A044E" stroke="#F472B6" stroke-width="1.8"/>
                    <text x="460" y="41" font-size="11.5" font-weight="900" fill="#F9A8D4" text-anchor="middle">予測結果</text>
                    <text x="16" y="80" font-size="11" font-weight="800" fill="#BAE6FD">一様乱数 r (0≦r＜1) の割り当て（例：打率 p=0.25）</text>
                    <rect x="16" y="88" width="122" height="24" fill="#16A34A" stroke="#FFF" stroke-width="1.5"/>
                    <text x="77" y="104" font-size="10.5" font-weight="900" fill="#FFF" text-anchor="middle">ヒット r＜0.25</text>
                    <rect x="138" y="88" width="366" height="24" fill="#334155" stroke="#FFF" stroke-width="1.5"/>
                    <text x="321" y="104" font-size="10.5" font-weight="900" fill="#E2E8F0" text-anchor="middle">アウト 0.25≦r＜1.00</text>
                </svg><ul><li><strong>モデル化</strong>：本質を抜き出して単純化すること（誤差は必ず生じる）。</li><li><strong>確率的シミュレーション</strong>：確率pなら <code>0 &lt;= r &lt; p</code> で当たり判定。</li></ul>`
            },
            {
                label: '3. 仮説検定(5%/1%)',
                html: `<svg viewBox="0 0 520 126" role="img" aria-label="仮説検定p値と有意水準5%および1%の境界" style="width:100%;max-width:520px;height:auto;display:block;margin:4px auto 8px;background:#0B1224;border-radius:8px;">
                    <text x="16" y="19" font-size="11" font-weight="900" fill="#BAE6FD">帰無仮説 H0 分布と p値（赤）の判定ライン</text>
                    <rect x="24" y="68" width="54" height="32" fill="#22D3EE" rx="2"/>
                    <rect x="82" y="42" width="54" height="58" fill="#22D3EE" rx="2"/>
                    <rect x="140" y="30" width="54" height="70" fill="#22D3EE" rx="2"/>
                    <rect x="198" y="46" width="54" height="54" fill="#22D3EE" rx="2"/>
                    <rect x="256" y="66" width="54" height="34" fill="#22D3EE" rx="2"/>
                    <rect x="314" y="80" width="54" height="20" fill="#FACC15" rx="2"/>
                    <rect x="372" y="88" width="54" height="12" fill="#EF4444" rx="2"/>
                    <rect x="430" y="94" width="54" height="6" fill="#EF4444" rx="2"/>
                    <line x1="312" y1="24" x2="312" y2="104" stroke="#FACC15" stroke-width="2" stroke-dasharray="4 3"/>
                    <text x="312" y="117" font-size="10" font-weight="900" fill="#FEF08A" text-anchor="middle">5%壁</text>
                    <line x1="370" y1="24" x2="370" y2="104" stroke="#F472B6" stroke-width="2" stroke-dasharray="4 3"/>
                    <text x="370" y="117" font-size="10" font-weight="900" fill="#F9A8D4" text-anchor="middle">1%壁</text>
                    <text x="430" y="76" font-size="10" font-weight="900" fill="#FCA5A5" text-anchor="middle">p値 &lt; α → 棄却!</text>
                </svg><ul><li><strong>p値 &lt; 有意水準 α</strong>：レアすぎる → <strong>帰無仮説を棄却</strong>。</li><li><strong>p値 ≧ 有意水準 α</strong>：十分起きうる → <strong>棄却できない</strong>（差がないと証明ではない）。</li></ul>`
            }
        ]
    }) : null;

    function playSe(fn) {
        if (sound && typeof sound[fn] === 'function') sound[fn]();
    }

    function setCoach(mood, msg, bannerText) {
        state.coachMood = mood;
        const moodMap = { normal: '😐 通常采配', doya: '✨ ドヤ採点', kyomu: '💧 虚無ショック', sleep: '💤 爆睡中' };
        const mEl = document.getElementById('coach-mood-label');
        const msgEl = document.getElementById('coach-msg');
        const bEl = document.getElementById('field-banner');
        if (mEl) mEl.textContent = moodMap[mood] || '😐 通常';
        if (msgEl && msg) msgEl.textContent = msg;
        if (bEl && bannerText) bEl.textContent = bannerText;
        drawCoach();
    }

    function updateHud() {
        const hs = document.getElementById('sb-home-score');
        const aw = document.getElementById('sb-away-score');
        const inn = document.getElementById('sb-inning');
        const pts = document.getElementById('sb-pts');
        if (hs) hs.textContent = String(state.homeScore);
        if (aw) aw.textContent = String(state.awayScore);
        if (inn) inn.textContent = state.screen === 'title' ? 'PRE' : (state.screen === 'clear' ? 'FIN' : `${state.inning}回表`);
        if (pts) pts.textContent = String(state.pts).padStart(4, '0');

        ['b1', 'b2', 'b3'].forEach((id, i) => {
            const el = document.getElementById('lamp-' + id);
            if (el) el.classList.toggle('on', i < state.balls);
        });
        ['s1', 's2'].forEach((id, i) => {
            const el = document.getElementById('lamp-' + id);
            if (el) el.classList.toggle('on', i < state.strikes);
        });
        ['o1', 'o2'].forEach((id, i) => {
            const el = document.getElementById('lamp-' + id);
            if (el) el.classList.toggle('on', i < state.outs);
        });

        const i1Done = state.inn1.simpsonOk && state.inn1.blankOk;
        const i2Done = state.inn2.modelOk && state.inn2.simDone;
        const i3Done = state.inn3.judged.A && state.inn3.judged.B;
        const qOkCnt = QUIZZES.filter(q => state.inn4.answers[q.id] === q.ans).length;

        const setPill = (id, chkId, ok, textOk, textWait) => {
            const p = document.getElementById(id);
            const c = document.getElementById(chkId);
            if (p) { p.textContent = ok ? textOk : textWait; p.classList.toggle('done', ok); }
            if (c) c.textContent = ok ? '✓' : '';
        };
        setPill('pill-inn1', 'chk-inn1', i1Done, 'クリア ✓', '未クリア');
        setPill('pill-inn2', 'chk-inn2', i2Done, 'クリア ✓', '未クリア');
        setPill('pill-inn3', 'chk-inn3', i3Done, 'クリア ✓', '未クリア');
        setPill('pill-inn4', 'chk-inn4', qOkCnt === QUIZZES.length, `${qOkCnt}/${QUIZZES.length} 満点✓`, `${qOkCnt}/${QUIZZES.length} 正解`);
        updateGuides();
    }

    // ===== 1〜3回表 動的STEPナビガイド =====
    function clearGuidePulses() {
        document.querySelectorAll('.guide-pulse').forEach(el => el.classList.remove('guide-pulse'));
    }

    function pulseEl(selectorOrId) {
        const el = selectorOrId.startsWith('#') || selectorOrId.startsWith('.')
            ? document.querySelector(selectorOrId)
            : document.getElementById(selectorOrId);
        if (el && state.guideOn) el.classList.add('guide-pulse');
    }

    function setGuideState(inn, stepLabel, text, isDone) {
        const bar = document.getElementById(`guide-inn${inn}`);
        const sEl = document.getElementById(`guide-step-${inn}`);
        const tEl = document.getElementById(`guide-text-${inn}`);
        if (bar) bar.style.display = state.guideOn ? 'block' : 'none';
        if (sEl) {
            sEl.textContent = stepLabel;
            sEl.classList.toggle('is-done', Boolean(isDone));
        }
        if (tEl) tEl.textContent = text;
    }

    function updateGuides() {
        clearGuidePulses();
        const btnToggle = document.getElementById('btn-guide-toggle');
        if (btnToggle) {
            btnToggle.textContent = state.guideOn ? '🧭 ガイド: ON' : '🧭 ガイド: OFF';
            btnToggle.classList.toggle('is-guide-on', state.guideOn);
        }

        // 1回表
        if (state.inn1.mode !== 'cross' && !state.inn1.simpsonOk) {
            setGuideState(1, 'STEP 1 / 3', '👉 まずは「🔀 クロス集計（投手左右別）」ボタンを押して、隠れた打率を見よう！', false);
            if (state.inning === 1) pulseEl('btn-tab-cross');
        } else if (!state.inn1.simpsonOk) {
            setGuideState(1, 'STEP 2 / 3', '👉 「対左投手（今日の先発）」の列を比べて、代打ボタンを選ぼう！', false);
            if (state.inning === 1) pulseEl('inn1-simpson-box');
        } else if (!state.inn1.blankOk) {
            setGuideState(1, 'STEP 3 / 3', '👉 下のクロス集計表で「合計16 - 5 - 3」を計算して※の数を押そう！', false);
            if (state.inning === 1) pulseEl('inn1-blank-choices');
        } else {
            setGuideState(1, 'COMPLETE ✓', '🎉 1回表クリア！「▶ 2回表（モデル化＆乱数）へ」を押して進もう！', true);
            if (state.inning === 1) pulseEl('btn-next-inn2');
        }

        // 2回表
        if (!state.inn2.modelOk) {
            setGuideState(2, 'STEP 1 / 2', '👉 6枚のカードから「ヒット予測に本当に必要な3つ」をタップして採用しよう！', false);
            if (state.inning === 2) pulseEl('factor-grid');
        } else if (!state.inn2.simDone) {
            setGuideState(2, 'STEP 2 / 2', '👉 打率スライダーを確認して「⚾ 乱数で10打席シミュレーション実行！」を押そう！', false);
            if (state.inning === 2) pulseEl('btn-sim-10');
        } else {
            setGuideState(2, 'COMPLETE ✓', '🎉 2回表クリア！「▶ 3回表（仮説検定）へ」を押して進もう！', true);
            if (state.inning === 2) pulseEl('btn-next-inn3');
        }

        // 3回表
        if (!state.inn3.mcDone.A) {
            if (state.inn3.curCase !== 'A') {
                setGuideState(3, 'STEP 1 / 4', '👉 まず「Case A」タブを押してから1000回試行を実行しよう！', false);
                if (state.inning === 3) pulseEl('btn-case-a');
            } else {
                setGuideState(3, 'STEP 1 / 4', '👉 「🔥 1000回試行スタート！」を押して Case A の p値を測ろう！', false);
                if (state.inning === 3) pulseEl('btn-run-mc');
            }
        } else if (!state.inn3.judged.A) {
            setGuideState(3, 'STEP 2 / 4', '👉 タコメーターが「5%壁」より左（未満）か右（以上）かを見て判定しよう！', false);
            if (state.inning === 3) pulseEl('hyp-judge-box');
        } else if (!state.inn3.mcDone.B) {
            if (state.inn3.curCase !== 'B') {
                setGuideState(3, 'STEP 3 / 4', '👉 次は「Case B: 普通バット」タブに切り替えてみよう！', false);
                if (state.inning === 3) pulseEl('btn-case-b');
            } else {
                setGuideState(3, 'STEP 3 / 4', '👉 「🔥 1000回試行スタート！」を押して Case B の p値を測ろう！', false);
                if (state.inning === 3) pulseEl('btn-run-mc');
            }
        } else if (!state.inn3.judged.B) {
            setGuideState(3, 'STEP 4 / 4', '👉 Case B のタコメーターが「5%壁」より左か右かを見て判定しよう！', false);
            if (state.inning === 3) pulseEl('hyp-judge-box');
        } else {
            setGuideState(3, 'COMPLETE ✓', '🎉 3回表クリア！「▶ 4回表（共通テスト演習）」で腕試ししよう！', true);
            if (state.inning === 3) pulseEl('btn-next-inn4');
        }
    }

    function toggleGuide() {
        playSe('playClick');
        state.guideOn = !state.guideOn;
        updateGuides();
    }

    function toggleHint(inn) {
        playSe('playClick');
        const el = document.getElementById(`hint-body-${inn}`);
        if (!el) return;
        el.style.display = (el.style.display === 'none' || !el.style.display) ? 'block' : 'none';
    }

    // ===== Canvas描画 =====
    function drawCoach() {
        const cv = document.getElementById('coach-canvas');
        if (!cv || !window.LegoPixelWorld) return;
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        window.LegoPixelWorld.drawSprite(ctx, 'chikuwa', 0, 0, 4, state.tick, { mood: state.coachMood });
    }

    function drawField() {
        const cv = document.getElementById('field-canvas');
        if (!cv || !window.LegoPixelWorld) return;
        const ctx = cv.getContext('2d');
        const W = cv.width, H = cv.height;
        // 芝生ストライプ
        for (let y = 0; y < H; y += 20) {
            ctx.fillStyle = (Math.floor(y / 20) % 2 === 0) ? '#15803D' : '#166534';
            ctx.fillRect(0, y, W, 20);
        }
        // 外野フェンスライン
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(W / 2, H + 40, 260, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();

        // 内野ダートダイヤモンド
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.moveTo(W / 2, 74);
        ctx.lineTo(W / 2 + 128, 140);
        ctx.lineTo(W / 2, 198);
        ctx.lineTo(W / 2 - 128, 140);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 内野芝生
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.moveTo(W / 2, 92);
        ctx.lineTo(W / 2 + 94, 140);
        ctx.lineTo(W / 2, 180);
        ctx.lineTo(W / 2 - 94, 140);
        ctx.closePath();
        ctx.fill();

        // ベース
        ctx.fillStyle = '#FFFFFF';
        [[W / 2, 74], [W / 2 + 128, 140], [W / 2, 198], [W / 2 - 128, 140]].forEach(([bx, by]) => {
            ctx.fillRect(bx - 5, by - 4, 10, 8);
        });

        // キャラ配置（投手：ブロッコリー／打者：一匹狼／ベンチ：ちくわ／守備：ナス）
        const LPW = window.LegoPixelWorld;
        LPW.drawSprite(ctx, 'broccoli', W / 2 - 16, 114, 2, state.tick, { shadow: true });
        LPW.drawSprite(ctx, 'wolf', W / 2 - 44, 168, 2, state.tick, { shadow: true, mood: state.ballAnim > 0 ? 'doya' : 'normal' });
        LPW.drawSprite(ctx, 'onigiri', W / 2 + 114, 114, 2, state.tick, { shadow: true });
        LPW.drawSprite(ctx, 'eggplant', W / 2 - 146, 114, 2, state.tick, { shadow: true });
        LPW.drawSprite(ctx, 'chikuwa', 36, 146, 2, state.tick, { shadow: true, mood: state.coachMood });
        LPW.drawSprite(ctx, 'shiba', W - 76, 146, 2, state.tick, { shadow: true });

        // ヒット弾道アニメ
        if (state.ballAnim > 0) {
            const p = 1 - state.ballAnim / 10;
            const bx = W / 2 - 10 + p * 180;
            const by = 180 - Math.sin(p * Math.PI) * 140;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(bx, by, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2;
            ctx.stroke();
            state.ballAnim--;
        }

        // 外枠ピクセルSFC額縁
        LPW.drawSfcFrame(ctx, W, H, 8, 'edo');
    }

    function triggerHit(runs, pts, banner, msg) {
        state.homeScore += runs;
        state.pts += pts;
        state.ballAnim = 10;
        state.balls = 0; state.strikes = 0;
        playSe('playSuccess');
        setCoach('doya', msg, banner);
        updateHud();
        drawField();
    }

    function triggerStrike(msg, banner) {
        state.strikes = Math.min(2, state.strikes + 1);
        state.awayScore += 0;
        playSe('playHarisen');
        setCoach('kyomu', msg, banner);
        updateHud();
        drawField();
    }

    // ===== 画面・イニング遷移 =====
    function showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const el = document.getElementById(id);
        if (el) el.classList.add('active');
        state.screen = id.replace('screen-', '');
        window.scrollTo({ top: 0, behavior: 'instant' });
        updateHud();
    }

    function startGame() {
        playSe('playClick');
        showScreen('screen-play');
        jumpToInning(state.inning || 1);
        drawField();
        drawCoach();
    }

    function startAndJump(inn) {
        playSe('playClick');
        showScreen('screen-play');
        jumpToInning(inn);
    }

    function jumpToPlay() {
        playSe('playClick');
        showScreen('screen-play');
        drawField();
        drawCoach();
    }

    function jumpToInning(n) {
        if (state.screen !== 'play') showScreen('screen-play');
        state.inning = n;
        document.querySelectorAll('.inn-tab').forEach(b => b.classList.toggle('active', Number(b.dataset.inn) === n));
        document.querySelectorAll('.inn-panel').forEach((p, idx) => p.classList.toggle('active', idx + 1 === n));
        updateHud();
        drawField();
        if (n === 3) drawHistogram(HYP_CASES[state.inn3.curCase].kObs, state.inn3.lastDist);
    }

    function restartTitle() {
        playSe('playClick');
        showScreen('screen-title');
    }

    function toggleAudio() {
        if (!sound) return;
        const btn = document.getElementById('btn-audio');
        const on = sound.toggleBgm(state.screen === 'title' ? 'title' : 'main', btn);
        if (btn) btn.textContent = on ? '🔊 音声ON' : '🔇 消音';
    }

    function openTora() {
        if (toraModal) toraModal.open();
    }

    // ===== 1回表：クロス集計＆シンプソン =====
    function renderInn1Table() {
        const wrap = document.getElementById('inn1-table-wrap');
        if (!wrap) return;
        if (state.inn1.mode === 'simple') {
            wrap.innerHTML = `
                <table class="data-tbl">
                    <thead><tr><th>選手</th><th>安打 / 打数</th><th>全体打率（単純集計）</th></tr></thead>
                    <tbody>
                        <tr><td>選手A（ちくわ）</td><td>30 / 100</td><td class="hi-trap">.300（一見上！）</td></tr>
                        <tr><td>選手B（おにぎり）</td><td>26 / 100</td><td>.260</td></tr>
                    </tbody>
                </table>`;
        } else {
            wrap.innerHTML = `
                <table class="data-tbl">
                    <thead><tr><th>選手</th><th>対右投手</th><th>対左投手（今日の先発）</th><th>合計</th></tr></thead>
                    <tbody>
                        <tr><td>選手A（ちくわ）</td><td>28/80 (.350)</td><td>2/20 (.100)</td><td>30/100 (.300)</td></tr>
                        <tr><td>選手B（おにぎり）</td><td class="hi-good">8/20 (.400)</td><td class="hi-good">18/80 (.225)</td><td>26/100 (.260)</td></tr>
                    </tbody>
                </table>`;
        }
        const bS = document.getElementById('btn-tab-simple');
        const bC = document.getElementById('btn-tab-cross');
        if (bS) bS.classList.toggle('active', state.inn1.mode === 'simple');
        if (bC) bC.classList.toggle('active', state.inn1.mode === 'cross');
    }

    function setTableMode(mode) {
        playSe('playClick');
        state.inn1.mode = mode;
        renderInn1Table();
        if (mode === 'cross') {
            setCoach('doya', '「おっ！投手左右別にしたら右も左も選手Bが上ちく！これがシンプソンのパラドックス！」', 'CROSS-TAB OPEN!');
        }
        updateGuides();
    }

    function pickBatter(who) {
        const fb = document.getElementById('fb-simpson');
        const btnA = document.getElementById('btn-pick-a');
        const btnB = document.getElementById('btn-pick-b');
        if (who === 'B') {
            if (btnB) btnB.classList.add('is-correct');
            if (btnA) btnA.classList.remove('is-wrong');
            if (fb) { fb.className = 'feedback-line ok'; fb.textContent = '⭕ 大正解！対左投手は B(.225) ＞ A(.100)。単純集計の罠を突破！'; }
            if (!state.inn1.simpsonOk) {
                state.inn1.simpsonOk = true;
                triggerHit(1, 200, 'HIT! クロス集計で先制点!!', '「全体.300に騙されずBを選べたのは神采配ちく！」');
            }
        } else {
            if (btnA) btnA.classList.add('is-wrong');
            if (fb) { fb.className = 'feedback-line ng'; fb.textContent = '❌ 惜しい！上の「🔀 クロス集計」を開いて対左投手の打率を比べよう！'; }
            triggerStrike('「単純集計だけ見たら罠にハマったちく…クロス集計を開くちく！」', 'STRIKE! 層別チェック不足！');
        }
    }

    function answerBlank(val) {
        const fb = document.getElementById('fb-blank');
        if (val === 8) {
            if (fb) { fb.className = 'feedback-line ok'; fb.textContent = '⭕ 正解！16 - 5 - 3 = 8 チームです！'; }
            if (!state.inn1.blankOk) {
                state.inn1.blankOk = true;
                triggerHit(1, 150, '2 BASE HIT! 合計逆算クリア!!', '「縦横の合計から空欄を引くだけ、楽勝ちく！」');
            }
        } else {
            if (fb) { fb.className = 'feedback-line ng'; fb.textContent = '❌ 合計16から「5」と「3」を引いてみよう！'; }
            triggerStrike('「引き算ミスちく…16 - 5 - 3 だちく！」', 'FOUL! 計算し直し！');
        }
    }

    // ===== 2回表：モデル化＆乱数シミュレーション =====
    function renderFactors() {
        const grid = document.getElementById('factor-grid');
        if (!grid) return;
        grid.innerHTML = FACTORS.map(f => {
            const on = state.inn2.picked.has(f.id);
            const cls = on ? (f.need ? 'factor-card is-keep' : 'factor-card is-drop') : 'factor-card';
            const badge = on ? (f.need ? '⭕ 採用！' : '❌ ノイズ') : 'タップして判定';
            return `<button type="button" class="${cls}" data-fid="${f.id}">${f.label}<br><small>${badge}</small></button>`;
        }).join('');
        grid.querySelectorAll('.factor-card').forEach(btn => {
            btn.addEventListener('click', () => toggleFactor(btn.dataset.fid));
        });
    }

    function toggleFactor(fid) {
        const item = FACTORS.find(f => f.id === fid);
        if (!item) return;
        state.inn2.picked.add(fid);
        renderFactors();
        const fb = document.getElementById('fb-model');
        if (item.need) {
            playSe('playLightOn');
            const needDone = FACTORS.filter(f => f.need).every(f => state.inn2.picked.has(f.id));
            if (needDone && !state.inn2.modelOk) {
                state.inn2.modelOk = true;
                if (fb) { fb.className = 'feedback-line ok'; fb.textContent = '⭕ モデル化完了！必要な3要素を抜き出して単純化できました！'; }
                triggerHit(1, 200, 'MODEL READY! 本質3要素を採用！', '「余計な情報を捨てるのがモデル化のコツちく！」');
            } else if (fb) {
                fb.className = 'feedback-line ok'; fb.textContent = `⭕ 「${item.label}」はモデルに必須！（残りを確認しよう）`;
            }
        } else {
            triggerStrike(`「${item.label}はヒットと無関係なノイズちく…単純化して捨てるちく！」`, 'NOISE! 単純化で除外！');
            if (fb) { fb.className = 'feedback-line ng'; fb.textContent = `❌ 「${item.label}」は単純化のためモデルから除外する要素です。`; }
        }
    }

    function updateRateBar() {
        const slider = document.getElementById('rate-slider');
        const val = slider ? Number(slider.value) : 25;
        const p = (val / 100).toFixed(2);
        const valEl = document.getElementById('rate-val');
        const hitEl = document.getElementById('prob-hit-seg');
        const outEl = document.getElementById('prob-out-seg');
        if (valEl) valEl.textContent = p;
        if (hitEl) { hitEl.style.width = `${val}%`; hitEl.textContent = val >= 20 ? `ヒット(r＜${p})` : `${val}%`; }
        if (outEl) { outEl.style.width = `${100 - val}%`; outEl.textContent = `アウト(r≧${p})`; }
    }

    function runTenAtBats() {
        const slider = document.getElementById('rate-slider');
        const p = (slider ? Number(slider.value) : 25) / 100;
        let hits = 0;
        const tokens = [];
        for (let i = 1; i <= 10; i++) {
            const r = Math.random();
            const isHit = r < p;
            if (isHit) hits++;
            tokens.push(`${i}:${r.toFixed(2)}${isHit ? '⭕' : '×'}`);
        }
        const log = document.getElementById('sim-10-log');
        if (log) log.textContent = `打率設定 ${p.toFixed(2)} → 10打席結果：${hits}安打！\n${tokens.join('  ')}`;
        if (!state.inn2.simDone) {
            state.inn2.simDone = true;
            triggerHit(hits >= 3 ? 1 : 0, 150, `SIM COMPLETE! 10打数${hits}安打！`, '「同じ打率でも乱数で毎回結果がブレるのが分かるちく！」');
        } else {
            playSe('playClick');
            updateHud();
        }
    }

    // ===== 3回表：仮説検定＆F1レース風タコメーター =====
    function updateAlphaUi() {
        const a = state.inn3.alpha;
        const b5 = document.getElementById('btn-alpha-5');
        const b1 = document.getElementById('btn-alpha-1');
        const la = document.getElementById('lead-alpha');
        const ta = document.getElementById('tacho-alpha-lbl');
        const lim = document.getElementById('tacho-limit');
        const limLbl = document.getElementById('tacho-limit-lbl');
        const wall = document.getElementById('tacho-wall-lbl');
        const badge = document.getElementById('alpha-boundary-badge');
        if (b5) b5.classList.toggle('active', a === 5);
        if (b1) b1.classList.toggle('active', a === 1);
        if (la) la.textContent = `${a}%`;
        if (ta) ta.textContent = `${a}%`;
        const leftPct = a === 1 ? '2%' : '10%';
        if (lim) lim.style.left = leftPct;
        if (limLbl) limLbl.textContent = `${a}%`;
        if (wall) {
            wall.style.left = a === 1 ? '5%' : '10%';
            wall.style.transform = a === 1 ? 'none' : 'translateX(-50%)';
            wall.textContent = `${a}%壁`;
        }
        if (badge) {
            badge.textContent = state.inn3.boundaryOk ? '🏆 境界マスター(5%↔1%) ✓' : '境界体験: α=1%でCase A判定';
            badge.classList.toggle('done', state.inn3.boundaryOk);
        }
    }

    function renderMcHistory() {
        const el = document.getElementById('mc-history');
        if (!el) return;
        const c = state.inn3.curCase;
        const hist = state.inn3.mcHistory[c] || [];
        if (hist.length >= 2) {
            const listStr = hist.map((v, idx) => `${idx + 1}回目 ${v}%`).join(' → ');
            el.textContent = `🎲 試行ゆらぎ履歴: ${listStr}（理論値 ${HYP_CASES[c].theoryP.toFixed(2)}% の周りで毎回わずかにブレる！）`;
        } else if (hist.length === 1) {
            el.textContent = `💡 もう一度「1000回試行」を押すと、乱数による p値のゆらぎを比較できます！`;
        } else {
            el.textContent = '';
        }
    }

    function refreshTachoMeta() {
        const c = state.inn3.curCase;
        const info = HYP_CASES[c];
        const a = state.inn3.alpha;
        const tm = document.getElementById('tacho-meta');
        if (!tm) return;
        if (!state.inn3.mcDone[c]) {
            tm.textContent = '「🔥 1000回試行スタート！」を押して p値を測ろう！';
            return;
        }
        const tailCnt = state.inn3.lastRate !== null ? Math.round((state.inn3.lastRate / 100) * 1000) : 0;
        if (info.theoryP < a) {
            tm.textContent = `🚨 理論p値 ${info.theoryP.toFixed(2)}% ＜ ${a}%（実測 ${tailCnt}/1000回）→ かなりレア！棄却する？`;
        } else if (a === 1 && info.theoryP < 5) {
            tm.textContent = `⚠️ 理論p値 ${info.theoryP.toFixed(2)}% ≧ 1%（5%なら棄却だが、1%基準では棄却できない！）`;
        } else {
            tm.textContent = `🟢 理論p値 ${info.theoryP.toFixed(2)}% ≧ ${a}%（実測 ${tailCnt}/1000回）→ 偶然でも十分起きる！`;
        }
    }

    function setAlpha(val) {
        playSe('playClick');
        state.inn3.alpha = val === 1 ? 1 : 5;
        updateAlphaUi();
        refreshTachoMeta();
        if (state.inn3.alpha === 1 && state.inn3.curCase === 'A') {
            setCoach('normal', '「有意水準を1%に厳しくしたちく！p=1.97%は赤壁より左か右か確認して判定するちく！」', 'ALPHA 1% (STRICT MODE)');
        }
        updateGuides();
    }

    function selectHypCase(c) {
        playSe('playClick');
        state.inn3.curCase = c;
        state.inn3.lastDist = null;
        state.inn3.lastRate = null;
        const bA = document.getElementById('btn-case-a');
        const bB = document.getElementById('btn-case-b');
        const dEl = document.getElementById('hyp-desc');
        const fb = document.getElementById('fb-hyp');
        const tr = document.getElementById('tacho-readout');
        const tf = document.getElementById('tacho-fill');
        if (bA) bA.classList.toggle('active', c === 'A');
        if (bB) bB.classList.toggle('active', c === 'B');
        if (dEl) dEl.innerHTML = `<strong>${HYP_CASES[c].label}</strong>：${HYP_CASES[c].desc}`;
        if (fb) fb.textContent = '';
        if (tr) tr.textContent = state.inn3.mcDone[c] ? `p値 ≈ ${HYP_CASES[c].theoryP.toFixed(2)}%` : '未計測';
        if (tf) tf.style.width = state.inn3.mcDone[c] ? `${Math.max(3, Math.min(100, (HYP_CASES[c].theoryP / 50) * 100))}%` : '0%';
        refreshTachoMeta();
        renderMcHistory();
        drawHistogram(HYP_CASES[c].kObs, null);
        updateGuides();
    }

    function drawHistogram(kObs, simDistPct) {
        const cv = document.getElementById('hist-canvas');
        if (!cv) return;
        const ctx = cv.getContext('2d');
        const W = cv.width, H = cv.height;
        ctx.fillStyle = '#050911';
        ctx.fillRect(0, 0, W, H);

        const data = simDistPct || BINOM_THEORY_PCT;
        const maxPct = 34;
        const padL = 36, padR = 16, padT = 22, padB = 26;
        const chartW = W - padL - padR;
        const chartH = H - padT - padB;
        const bw = chartW / 11;

        // タイトル
        ctx.fillStyle = '#BAE6FD';
        ctx.font = 'bold 12px Consolas, sans-serif';
        ctx.fillText(simDistPct ? '1000回シミュレーション分布 (H0: p=0.25)' : '理論二項分布 Binom(10, 0.25) [赤=観測値以上]', padL, 14);

        // 軸
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, H - padB);
        ctx.lineTo(W - padR, H - padB);
        ctx.stroke();

        for (let k = 0; k <= 10; k++) {
            const pct = data[k] || 0;
            const bh = Math.min(chartH, (pct / maxPct) * chartH);
            const x = padL + k * bw + 4;
            const y = H - padB - bh;
            const isTail = k >= kObs;
            ctx.fillStyle = isTail ? '#EF4444' : '#22D3EE';
            ctx.fillRect(x, y, Math.max(8, bw - 8), bh);
            ctx.fillStyle = isTail ? '#FCA5A5' : '#CBD5E1';
            ctx.font = 'bold 11px Consolas, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(k), x + (bw - 8) / 2, H - 8);
            if (pct >= 0.3) {
                ctx.fillText(`${pct.toFixed(1)}%`, x + (bw - 8) / 2, y - 3);
            }
        }
        ctx.textAlign = 'left';
    }

    function runMonteCarlo() {
        const c = state.inn3.curCase;
        const info = HYP_CASES[c];
        const trials = 1000;
        const counts = new Array(11).fill(0);
        let tail = 0;
        for (let t = 0; t < trials; t++) {
            let h = 0;
            for (let i = 0; i < 10; i++) {
                if (Math.random() < 0.25) h++;
            }
            counts[h]++;
            if (h >= info.kObs) tail++;
        }
        const simPct = counts.map(n => (n / trials) * 100);
        const simTailPct = (tail / trials) * 100;
        state.inn3.mcDone[c] = true;
        state.inn3.lastDist = simPct;
        state.inn3.lastRate = simTailPct;
        const hist = state.inn3.mcHistory[c];
        hist.push(simTailPct.toFixed(1));
        if (hist.length > 4) hist.shift();

        drawHistogram(info.kObs, simPct);

        // タコメーター更新（50%でフル幅100%）
        const fillW = Math.min(100, (info.theoryP / 50) * 100);
        const tf = document.getElementById('tacho-fill');
        const tr = document.getElementById('tacho-readout');
        if (tf) tf.style.width = `${Math.max(3, fillW)}%`;
        if (tr) tr.textContent = `p値 ≈ ${info.theoryP.toFixed(2)}% (実測 ${simTailPct.toFixed(1)}%)`;
        refreshTachoMeta();
        renderMcHistory();
        playSe('playLightOn');
        updateGuides();
    }

    function judgeHyp(choice) {
        const c = state.inn3.curCase;
        const info = HYP_CASES[c];
        const a = state.inn3.alpha;
        const expected = info.theoryP < a ? 'reject' : 'keep';
        const fb = document.getElementById('fb-hyp');
        if (choice === expected) {
            const isBoundaryBonus = (c === 'A' && a === 1 && choice === 'keep');
            if (isBoundaryBonus) {
                if (!state.inn3.boundaryOk) {
                    state.inn3.boundaryOk = true;
                    state.pts += 100;
                }
                if (fb) {
                    fb.className = 'feedback-line ok';
                    fb.textContent = '🏆 境界マスター！同じ p=1.97% でも有意水準1%に厳しくすると「棄却できない」へ逆転！第1種の過誤（誤警報）を減らせます！';
                }
                setCoach('doya', '「同じp=1.97%でも有意水準1%なら棄却できない！あわてんぼうエラー（第1種の過誤）を減らす代わり、検出しにくくなるちく！」', 'BOUNDARY MASTER +100pt!');
                playSe('playSuccess');
                updateAlphaUi();
                updateHud();
            } else {
                if (fb) {
                    fb.className = 'feedback-line ok';
                    fb.textContent = expected === 'reject'
                        ? `⭕ 正解！p値 ${info.theoryP.toFixed(2)}% ＜ ${a}% なので帰無仮説を棄却！「偶然とは言いにくい！」`
                        : `⭕ 正解！p値 ${info.theoryP.toFixed(2)}% ≧ ${a}% なので棄却できない！「偶然の範囲内！」`;
                }
                if (!state.inn3.judged[c]) {
                    state.inn3.judged[c] = true;
                    const badge = document.getElementById(c === 'A' ? 'chk-case-a' : 'chk-case-b');
                    if (badge) badge.textContent = ' ✓';
                    triggerHit(2, 250, expected === 'reject' ? 'HOME RUN!! 偶然を棄却!' : 'NICE CALL! 誤検出を回避!', `「有意水準${a}%のラインを見事に判定できたちく！」`);
                } else {
                    playSe('playSuccess');
                }
            }
        } else {
            if (fb) { fb.className = 'feedback-line ng'; fb.textContent = `❌ 有意水準 ${a}% ライン（赤壁）より小さいか大きいかをタコメーターで見よう！`; }
            triggerStrike(`「p値と有意水準${a}%の大小関係が逆ちく…！」`, 'STRIKE! 判定逆転！');
        }
    }

    // ===== 4回表：共通テスト演習 専用インラインSVG図・表・グラフ生成 =====
    function buildQuizVisual(qid) {
        if (qid === 1) {
            return `<div class="mock-vis-wrap">
                <div class="mock-vis-cap">📋 表1 ＆ 図1：決勝進出16チームの区分別クロス集計・内訳帯グラフ</div>
                <table class="mock-tbl">
                    <thead><tr><th>区分</th><th>Q1未満</th><th>Q1〜Q3</th><th>Q3超え</th><th>計</th></tr></thead>
                    <tbody>
                        <tr><td><strong>決勝進出</strong></td><td>5</td><td class="q-blank" data-reveal="8" data-focus="1">［ ？ ］</td><td>3</td><td><strong>16</strong></td></tr>
                    </tbody>
                </table>
                <div class="mock-vis-svg-box" style="margin-top:6px;">
                    <svg viewBox="0 0 560 72" role="img" aria-label="決勝進出16チームの内訳帯グラフ">
                        <text x="12" y="18" font-size="12" font-weight="800" fill="#BAE6FD">内訳帯グラフ（全体 = 16 チーム）</text>
                        <rect x="12" y="28" width="167.5" height="28" fill="#22D3EE" stroke="#FFFFFF" stroke-width="1.5"/>
                        <text x="95" y="47" font-size="13" font-weight="900" fill="#03060C" text-anchor="middle">少: 5</text>
                        <rect x="179.5" y="28" width="268" height="28" fill="#713F12" stroke="#FACC15" stroke-width="2" stroke-dasharray="5 3"/>
                        <text x="313" y="47" font-size="14" font-weight="900" fill="#FEF08A" text-anchor="middle">中: ※</text>
                        <rect x="447.5" y="28" width="100.5" height="28" fill="#F472B6" stroke="#FFFFFF" stroke-width="1.5"/>
                        <text x="497" y="47" font-size="13" font-weight="900" fill="#03060C" text-anchor="middle">多: 3</text>
                    </svg>
                </div>
            </div>`;
        }
        if (qid === 2) {
            return `<div class="mock-vis-wrap" data-lab="simpson">
                <div class="mock-vis-cap">📊 図2：単純集計とクロス集計の打率逆転グラフ</div>
                <div class="mock-vis-svg-box">
                    <svg viewBox="0 0 560 156" role="img" aria-label="単純集計とクロス集計の打率逆転グラフ">
                        <text x="12" y="20" font-size="13" font-weight="900" fill="#FDE68A">【単純集計】全体打率</text>
                        <text x="12" y="42" font-size="12" font-weight="700" fill="#E2E8F0">選手A (30/100)</text>
                        <rect x="130" y="29" width="240" height="16" fill="#EF4444" rx="3"/><text x="378" y="42" font-size="12" font-weight="900" fill="#FCA5A5">.300</text>
                        <text x="12" y="64" font-size="12" font-weight="700" fill="#E2E8F0">選手B (26/100)</text>
                        <rect x="130" y="51" width="208" height="16" fill="#22D3EE" rx="3"/><text x="346" y="64" font-size="12" font-weight="900" fill="#BAE6FD">.260</text>
                        <line x1="12" y1="78" x2="548" y2="78" stroke="#475569" stroke-dasharray="4 4"/>
                        <text x="12" y="96" font-size="13" font-weight="900" fill="#86EFAC">【クロス集計】投手左右別 → 両方ともBが上！</text>
                        <text x="12" y="118" font-size="12" font-weight="700" fill="#E2E8F0">対右 (A vs B)</text>
                        <rect x="130" y="105" width="140" height="9" fill="#EF4444" rx="2"/><text x="276" y="114" font-size="11" fill="#FCA5A5">A .350</text>
                        <rect x="130" y="116" width="160" height="9" fill="#22C55E" rx="2"/><text x="296" y="125" font-size="11" font-weight="900" fill="#86EFAC">B .400</text>
                        <text x="12" y="144" font-size="12" font-weight="700" fill="#E2E8F0">対左 (A vs B)</text>
                        <rect x="130" y="131" width="40" height="9" fill="#EF4444" rx="2"/><text x="176" y="140" font-size="11" fill="#FCA5A5">A .100</text>
                        <rect x="130" y="142" width="90" height="9" fill="#22C55E" rx="2"/><text x="226" y="151" font-size="11" font-weight="900" fill="#86EFAC">B .225</text>
                        <rect x="366" y="96" width="182" height="52" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.5" data-focus="1"/>
                        <text x="457" y="117" font-size="12" font-weight="900" fill="#FEF08A" text-anchor="middle">全体と条件別で</text>
                        <text x="457" y="136" font-size="12" font-weight="900" fill="#FEF08A" text-anchor="middle">順位が逆転！</text>
                    </svg>
                </div>
            </div>`;
        }
        if (qid === 3) {
            return `<div class="mock-vis-wrap">
                <div class="mock-vis-cap">📊 図3：モデル化とシミュレーションのプロセス図</div>
                <div class="mock-vis-svg-box">
                <svg viewBox="0 0 560 120" role="img" aria-label="モデル化とシミュレーションのプロセス図">
                    <rect x="14" y="20" width="136" height="54" rx="10" fill="#1E293B" stroke="#22D3EE" stroke-width="2"/>
                    <text x="82" y="43" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">現実の現象</text>
                    <text x="82" y="61" font-size="11" fill="#94A3B8" text-anchor="middle">複雑・要因が多数</text>
                    <line x1="154" y1="47" x2="206" y2="47" stroke="#FACC15" stroke-width="3"/>
                    <polygon points="204,41 216,47 204,53" fill="#FACC15"/>
                    <text x="184" y="37" font-size="11" font-weight="900" fill="#FDE68A" text-anchor="middle">単純化</text>
                    <rect x="218" y="20" width="124" height="54" rx="10" fill="#0A145A" stroke="#FACC15" stroke-width="2" data-focus="1"/>
                    <text x="280" y="43" font-size="12" font-weight="900" fill="#FDE68A" text-anchor="middle">モデル</text>
                    <text x="280" y="61" font-size="11" fill="#BAE6FD" text-anchor="middle">本質だけ抽出</text>
                    <line x1="346" y1="47" x2="398" y2="47" stroke="#22C55E" stroke-width="3"/>
                    <polygon points="396,41 408,47 396,53" fill="#22C55E"/>
                    <text x="376" y="37" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">実行</text>
                    <rect x="410" y="20" width="136" height="54" rx="10" fill="#052E16" stroke="#22C55E" stroke-width="2"/>
                    <text x="478" y="43" font-size="12" font-weight="900" fill="#86EFAC" text-anchor="middle">結果</text>
                    <text x="478" y="61" font-size="11" fill="#CBD5E1" text-anchor="middle">予測・傾向分析</text>
                    <path d="M 478 78 L 478 102 L 82 102 L 82 78" fill="none" stroke="#F472B6" stroke-width="2" stroke-dasharray="6 4"/>
                    <polygon points="76,84 82,74 88,84" fill="#F472B6"/>
                    <text x="280" y="115" font-size="11" font-weight="900" fill="#F9A8D4" text-anchor="middle">現実との比較・誤差の検証（必ず誤差は生じうる）</text>
                </svg></div></div>`;
        }
        if (qid === 4) {
            return `<div class="mock-vis-wrap">
                <div class="mock-vis-cap">📊 図4：一様乱数 r（0以上1未満）と打率0.30の対応図</div>
                <div class="mock-vis-svg-box">
                <svg viewBox="0 0 560 98" role="img" aria-label="一様乱数0以上1未満の数直線対応図">
                    <text x="16" y="20" font-size="12" font-weight="900" fill="#BAE6FD">一様乱数 r の数直線（全体幅 = 1.00）</text>
                    <rect x="28" y="34" width="150" height="30" fill="#16A34A" stroke="#FFFFFF" stroke-width="2" data-focus="1"/>
                    <text x="103" y="54" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">ヒット (幅 0.30)</text>
                    <rect x="178" y="34" width="350" height="30" fill="#334155" stroke="#FFFFFF" stroke-width="2"/>
                    <text x="353" y="54" font-size="12" font-weight="900" fill="#E2E8F0" text-anchor="middle">アウト (幅 0.70)</text>
                    <text x="28" y="82" font-size="12" font-weight="800" fill="#FACC15" text-anchor="middle">0.00</text>
                    <text x="178" y="82" font-size="12" font-weight="900" fill="#86EFAC" text-anchor="middle">0.30</text>
                    <text x="528" y="82" font-size="12" font-weight="800" fill="#CBD5E1" text-anchor="middle">1.00(未満)</text>
                    <line x1="118" y1="22" x2="118" y2="33" stroke="#FEF08A" stroke-width="2"/>
                    <text x="118" y="18" font-size="11" font-weight="900" fill="#FEF08A" text-anchor="middle">例 r=0.18</text>
                </svg></div></div>`;
        }
        // Q5 & Q6: 二項分布 Binom(10, 0.25) ヒストグラム
        const kObs = qid === 5 ? 6 : 4;
        const pLabel = qid === 5 ? '赤の合計 = p値 1.97% < 5% (棄却!)' : '赤の合計 = p値 22.41% ≧ 5% (棄却できない)';
        const bars = BINOM_THEORY_PCT.map((pct, k) => {
            const x = 36 + k * 46 + 4;
            const h = Math.min(88, (pct / 30) * 88);
            const y = 114 - h;
            const fill = k >= kObs ? '#EF4444' : '#22D3EE';
            return `<rect x="${x}" y="${y.toFixed(1)}" width="36" height="${h.toFixed(1)}" fill="${fill}" rx="2"/>
                    <text x="${x + 18}" y="129" font-size="11" font-weight="700" fill="${k >= kObs ? '#FCA5A5' : '#CBD5E1'}" text-anchor="middle">${k}</text>
                    ${pct >= 0.3 ? `<text x="${x + 18}" y="${(y - 3).toFixed(1)}" font-size="9.5" font-weight="700" fill="#E2E8F0" text-anchor="middle">${pct.toFixed(1)}</text>` : ''}`;
        }).join('');
        const wallX = 36 + kObs * 46;
        return `<div class="mock-vis-wrap">
            <div class="mock-vis-cap">📊 図${qid}：二項分布 Binom(10, 0.25) の p値・棄却域ヒストグラム</div>
            <div class="mock-vis-svg-box">
            <svg viewBox="0 0 560 144" role="img" aria-label="二項分布Binom(10,0.25)のp値グラフ">
                <text x="36" y="18" font-size="12" font-weight="900" fill="#BAE6FD">帰無仮説 H0: p = 0.25 での安打数分布（n = 10）</text>
                <line x1="36" y1="28" x2="36" y2="114" stroke="#475569" stroke-width="1.5"/>
                <line x1="36" y1="114" x2="546" y2="114" stroke="#475569" stroke-width="1.5"/>
                ${bars}
                <line x1="${wallX}" y1="26" x2="${wallX}" y2="114" stroke="#FACC15" stroke-width="2" stroke-dasharray="4 3" data-focus="1"/>
                <rect x="292" y="24" width="252" height="24" rx="6" fill="#450A0A" stroke="#FACC15" stroke-width="1.5"/>
                <text x="418" y="40" font-size="11" font-weight="900" fill="#FEF08A" text-anchor="middle">${pLabel}</text>
            </svg></div></div>`;
    }

    // ===== 4回表：共通テスト演習（均等分散シャッフル＋消去法✂️） =====
    function shuffleArr(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function initQuizOrder() {
        const targets = QUIZZES.filter(q => !q.noShuffle);
        const slots = (window.LegoUI && typeof window.LegoUI.buildBalancedSlots === 'function')
            ? window.LegoUI.buildBalancedSlots(targets.length, 4)
            : targets.map((_, i) => i % 4);
        let tIdx = 0;
        QUIZZES.forEach(q => {
            if (q.noShuffle) {
                q._disp = [0, 1, 2, 3];
                state.inn4.order[q.id] = q._disp;
                return;
            }
            const targetSlot = slots[tIdx++];
            const dummies = shuffleArr([0, 1, 2, 3].filter(i => i !== q.ans));
            const disp = new Array(4);
            disp[targetSlot] = q.ans;
            let d = 0;
            for (let s = 0; s < 4; s++) {
                if (s !== targetSlot) disp[s] = dummies[d++];
            }
            state.inn4.order[q.id] = disp;
        });
    }

    function toggleElim(qid, oid) {
        playSe('playClick');
        if (!state.inn4.eliminated[qid]) state.inn4.eliminated[qid] = new Set();
        const set = state.inn4.eliminated[qid];
        if (set.has(oid)) set.delete(oid);
        else set.add(oid);
        renderQuizzes();
    }

    function renderQuizzes() {
        const area = document.getElementById('quiz-area');
        if (!area) return;
        const targets = state.inn4.retryOnlyWrong
            ? QUIZZES.filter(q => state.inn4.wrongIds.includes(q.id))
            : QUIZZES;

        area.innerHTML = targets.map(q => {
            const picked = state.inn4.answers[q.id];
            const answered = typeof picked === 'number';
            const isOk = answered && picked === q.ans;
            const cls = answered ? (isOk ? 'quiz-card q-ok' : 'quiz-card q-ng') : 'quiz-card';
            const order = state.inn4.order[q.id] || [0, 1, 2, 3];
            const elimSet = state.inn4.eliminated[q.id] || new Set();
            const optsHtml = order.map((origIdx, dispIdx) => {
                let oc = 'quiz-opt';
                if (answered) {
                    if (origIdx === q.ans) oc += ' picked-ok';
                    else if (origIdx === picked && origIdx !== q.ans) oc += ' picked-ng';
                }
                const isElim = elimSet.has(origIdx);
                return `<div class="quiz-opt-row ${isElim ? 'is-eliminated' : ''}">
                    <button type="button" class="${oc}" data-qid="${q.id}" data-oid="${origIdx}">${dispIdx + 1}. ${q.opts[origIdx]}</button>
                    <button type="button" class="quiz-elim-btn ${isElim ? 'active' : ''}" data-qid="${q.id}" data-oid="${origIdx}" title="消去法（斜線を引く）" aria-label="選択肢${dispIdx + 1}を消去">✂️</button>
                </div>`;
            }).join('');
            const expHtml = answered ? `<div class="quiz-exp">${isOk ? '⭕ 正解！ ' : '❌ 不正解： '}${q.exp}</div>` : '';
            return `
                <article class="${cls}">
                    <div class="quiz-head"><span>Q${q.id}. ${q.tag}</span><span>${answered ? (isOk ? 'PASS' : 'MISS') : '未解答'}</span></div>
                    <p class="quiz-text">${q.text}</p>
                    <div class="quiz-visual">${buildQuizVisual(q.id)}</div>
                    <div class="quiz-opts">${optsHtml}</div>
                    ${expHtml}
                </article>`;
        }).join('');

        area.querySelectorAll('.quiz-opt').forEach(btn => {
            btn.addEventListener('click', () => {
                const qid = Number(btn.dataset.qid);
                const oid = Number(btn.dataset.oid);
                answerQuiz(qid, oid);
            });
        });
        area.querySelectorAll('.quiz-elim-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                toggleElim(Number(btn.dataset.qid), Number(btn.dataset.oid));
            });
        });

        const wrongIds = QUIZZES.filter(q => typeof state.inn4.answers[q.id] === 'number' && state.inn4.answers[q.id] !== q.ans).map(q => q.id);
        state.inn4.wrongIds = wrongIds;
        const retryBtn = document.getElementById('btn-retry-wrong');
        if (retryBtn) retryBtn.style.display = wrongIds.length > 0 ? 'inline-block' : 'none';
    }

    function answerQuiz(qid, oid) {
        const q = QUIZZES.find(x => x.id === qid);
        if (!q) return;
        const firstTry = typeof state.inn4.answers[qid] !== 'number';
        state.inn4.answers[qid] = oid;
        if (oid === q.ans) {
            if (firstTry) state.pts += 150;
            playSe('playSuccess');
            setCoach('doya', `「Q${qid} 正解ちく！本番でもこの調子ちく！」`, `Q${qid} CLEAR!`);
        } else {
            playSe('playHarisen');
            setCoach('kyomu', `「Q${qid} 引っかかったちく…解説を読んで再挑戦するちく！」`, `Q${qid} MISS!`);
        }
        renderQuizzes();
        updateHud();
    }

    function retryWrongQuizzes() {
        playSe('playClick');
        state.inn4.retryOnlyWrong = true;
        state.inn4.wrongIds.forEach(id => { delete state.inn4.answers[id]; });
        renderQuizzes();
    }

    // ===== クリア画面 =====
    function showClearScreen() {
        playSe('playFanfare');
        const qOk = QUIZZES.filter(q => state.inn4.answers[q.id] === q.ans).length;
        const i1 = state.inn1.simpsonOk && state.inn1.blankOk;
        const i2 = state.inn2.modelOk && state.inn2.simDone;
        const i3 = state.inn3.judged.A && state.inn3.judged.B;
        const cleared = [i1, i2, i3].filter(Boolean).length;
        const rank = (cleared === 3 && qOk >= 5) ? 'SSS' : (cleared >= 2 && qOk >= 3 ? 'SS' : 'S');

        const rb = document.getElementById('clear-rank-badge');
        if (rb) rb.textContent = `RANK: ${rank}`;
        const grid = document.getElementById('clear-stats-grid');
        if (grid) {
            grid.innerHTML = `
                <div class="cstat-card"><span>得点</span><strong>${state.homeScore} - ${state.awayScore}</strong></div>
                <div class="cstat-card"><span>クリア回数</span><strong>${cleared} / 3 イニング</strong></div>
                <div class="cstat-card"><span>共通テスト演習</span><strong>${qOk} / ${QUIZZES.length} 問</strong></div>
                <div class="cstat-card"><span>スコア</span><strong>${state.pts} pt</strong></div>`;
        }
        if (window.LegoUI && typeof window.LegoUI.mountPasscodeBox === 'function') {
            window.LegoUI.mountPasscodeBox('passcode-slot', PASSCODE, sound, {
                badges: rank === 'SSS' ? ['★', '👑'] : (rank === 'SS' ? ['★'] : []),
                badgeDefs: [
                    { icon: '★', label: '全イニング突破', earned: cleared === 3 },
                    { icon: '👑', label: '演習5問以上', earned: qOk >= 5 }
                ],
                skipAutoStamp: true
            });
        }
        showScreen('screen-clear');
    }

    // グローバル公開（HTML onclick 用）
    Object.assign(window, {
        startGame, startAndJump, jumpToPlay, jumpToInning, restartTitle,
        toggleAudio, openTora, toggleGuide, toggleHint, setTableMode, pickBatter, answerBlank,
        updateRateBar, runTenAtBats, selectHypCase, setAlpha, runMonteCarlo,
        judgeHyp, retryWrongQuizzes, showClearScreen
    });

    // 監督表情テストボタン
    document.querySelectorAll('.mood-chip').forEach(btn => {
        btn.addEventListener('click', () => {
            playSe('playClick');
            setCoach(btn.dataset.mood || 'normal');
        });
    });

    // 初期描画＆アニメループ
    initQuizOrder();
    updateAlphaUi();
    renderInn1Table();
    renderFactors();
    updateRateBar();
    drawHistogram(6, null);
    renderQuizzes();
    drawCoach();
    drawField();
    updateHud();

    setInterval(() => {
        state.tick = (state.tick + 1) % 2;
        if (state.screen === 'play') {
            drawCoach();
            drawField();
        }
    }, 480);
})();
