/**
 * ============================================================================
 * LEGO PIXEL WORLD ENGINE (lego-pixel-world.js) v1.0
 * SFC 16-bit オーバーワールドCanvas ＋ インライン相棒バインダー
 * ----------------------------------------------------------------------------
 *  - 6バイオーム対応 (island / pyramid / town / network / edo / dungeon)
 *  - 金鋲＆四隅シアン宝石のSFC額縁・海波・海岸立体崖・丸石道路・海上木橋
 *  - 16×16 2コマピクセルスプライト（キャラ15種＋建物/地形/ギミック21種）
 *  - ステージノードクリック / 区画セルクリック / 主役スムーズ移動 / スパーク演出
 * ============================================================================
 */
(() => {
    'use strict';

    const DEFAULT_PAL = {
        K: '#0B0F19', W: '#FFFFFF', S: '#94A3B8', D: '#475569',
        A: '#FACC15', Y: '#FEF08A', O: '#F97316', R: '#EF4444',
        P: '#EC4899', M: '#FBCFE8', C: '#22D3EE', B: '#0284C7',
        G: '#22C55E', g: '#86EFAC', d: '#14532D', T: '#92400E',
        t: '#451A03', V: '#A855F7', v: '#581C87'
    };

    // 16×16 2コマ・ピクセルスプライト辞書 ('.' = 透過)
    const SPRITES = {
        // --- 風景・地形 ---
        palm: [
            ['....KKKK.KKKK...', '..KKGGGGKGGGGKK.', '.KGGgGGGKGGgGGK.', '.KGgKKGGGKKgGGK.', '..KKK..KGK..KKK.', '.KKGGKKTTTKKGGKK', 'KGGgKTTtTTKTgGGK', '.KKKK.KTTtK.KKKK', '......KTTtK.....', '.....KTTtTK.....', '.....KTTtK......', '....KTTtTK......', '....KTTtK.......', '...KTTtTK.......', '..KKTTTTKK......', '..KKKKKKKK......'],
            ['...KKKK.KKKK....', '.KKGGGGKGGGGKK..', 'KGGgGGGKGGgGGGK.', 'KGgKKGGGKKgGGK..', '.KKK...KGK..KKK.', '..KKGGKTTTKKGGK.', '.KGGgKTTtTTKgGK.', '..KKK.KTTtK.KKK.', '......KTTtK.....', '.....KTTtTK.....', '.....KTTtK......', '....KTTtTK......', '....KTTtK.......', '...KTTtTK.......', '..KKTTTTKK......', '..KKKKKKKK......']
        ],
        pine: [
            ['......KKKK......', '....KKGGGGKK....', '...KGGGgGGGGK...', '..KGGGGGGGGGGK..', '....KKGGGGKK....', '..KKGGgGGGGGKK..', '.KGGGGGGGGgGGGK.', '....KKGGGGKK....', '..KKGGGGgGGGKK..', '.KGGGGGGGGGGGGK.', '..KKKKKKKKKKKK..', '......KTTK......', '......KTTK......', '.....KTTTtK.....', '....KKKKKKKK....', '................'],
            ['......KKKK......', '....KKGGGGKK....', '...KGGGGgGGGK...', '..KGGGGGGGGGGK..', '....KKGGGGKK....', '..KKGGGGgGGGKK..', '.KGGgGGGGGGGGGK.', '....KKGGGGKK....', '..KKGGGgGGGGKK..', '.KGGGGGGGGGGGGK.', '..KKKKKKKKKKKK..', '......KTTK......', '......KTTK......', '.....KTtTTK.....', '....KKKKKKKK....', '................']
        ],
        kyomuhill: [
            ['................', '.....KKKKKK.....', '...KKGGGGGGKK...', '..KGGgGGGGGGGK..', '.KGGgGGGGGGdDK..', '.KGGWWKGGWWKdK..', 'KGGGWKWGGWKWdKK.', 'KGGGGGGGGGGGGdK.', 'KGGGGGKKKKGGGdK.', 'KGGGGGGGGGGGGdK.', 'KGGGGGGGGGGdDdK.', 'KGGGGGGGGGGdDdK.', 'KGGGGGGGGGddddK.', 'KKKKKKKKKKKKKKKK', '................', '................'],
            ['................', '................', '.....KKKKKK.....', '...KKGGGGGGKK...', '..KGGgGGGGGGGK..', '.KGGgGGGGGGdDK..', '.KGGKKKGGKKKdK..', 'KGGGGGGGGGGGGdK.', 'KGGGGGKKKKGGGdK.', 'KGGGGGGGGGGGGdK.', 'KGGGGGGGGGGdDdK.', 'KGGGGGGGGGGdDdK.', 'KGGGGGGGGGddddK.', 'KKKKKKKKKKKKKKKK', '................', '................']
        ],
        flower: [
            ['................', '..KK........KK..', '.KPPK......KAAK.', 'KPWWPK....KAWWAK', '.KPPK......KAAK.', '..KK...KK...KK..', '...KG.KPPK.KG...', '...KGKPWWPKG....', '..KGGGKPPKGGK...', '...KG..KK..KG...', '....KG.KG.KG....', '....KGGKGGGK....', '.....KKGGKK.....', '................', '................', '................'],
            ['................', '...KK......KK...', '..KPPK....KAAK..', '.KPWWPK..KAWWAK.', '..KPPK....KAAK..', '...KK..KK..KK...', '...KG.KPPK.KG...', '...KGKPWWPKG....', '..KGGGKPPKGGK...', '...KG..KK..KG...', '....KG.KG.KG....', '....KGGKGGGK....', '.....KKGGKK.....', '................', '................', '................']
        ],
        rock: [
            ['................', '.....KKKKKK.....', '...KKTTttTTKK...', '..KTTttttTTdDK..', '..KTtWWttTTdDK..', '.KKTtttTTdddKKK.', 'KTTKKTTdddKTTttK', 'KTttTKKKKKKTTtdK', 'KTtWWttTTKTTdddK', 'KTTttttTTddKdDKK', 'KTTtttTTddddKKdK', 'KTTddTTdddddTTdK', '.KddddddddddTddK', '.KKdddddddddddKK', '..KKKKKKKKKKKK..', '................']
        ],
        // --- 建物・NW設備・ダンジョン ---
        house: [
            ['.......KK.......', '.....KKRRKK.....', '...KKRRRRRRKK...', '..KRRRRWWRRRRK..', '.KRRRRRRRRRRRRK.', 'KKKKKKKKKKKKKKKK', '.KWWWWWWWWWWWWK.', '.KWKKWKAAKWKKWK.', '.KWKKWKAAKWKKWK.', '.KWWWWKAAKWWWWK.', '.KWWWWWWWWWWWWK.', '.KKKKKKKKKKKKKK.', '................', '................', '................', '................'],
            ['......W.........', '.......KK.......', '.....KKRRKK.....', '...KKRRRRRRKK...', '..KRRRRWWRRRRK..', '.KRRRRRRRRRRRRK.', 'KKKKKKKKKKKKKKKK', '.KWWWWWWWWWWWWK.', '.KWKKWKAAKWKKWK.', '.KWKKWKAAKWKKWK.', '.KWWWWKAAKWWWWK.', '.KWWWWWWWWWWWWK.', '.KKKKKKKKKKKKKK.', '................', '................', '................']
        ],
        school: [
            ['......KAAK......', '.....KWWWWK.....', '....KKKWWKKK....', '..KKBBBBBBBBKK..', '.KBBBBBBBBBBBBK.', 'KKKKKKKKKKKKKKKK', '.KWWWWWWWWWWWWK.', '.KWCKWCKWCKWCKWK', '.KWWWWWWWWWWWWK.', '.KWCKWCKWCKWCKWK', '.KWWWWKTTKWWWWK.', '.KWWWWKTTKWWWWK.', '.KKKKKKKKKKKKKK.', '................', '................', '................']
        ],
        office: [
            ['..KKKKKKKKKKKK..', '.KBBBBBBBBBBBBK.', '.KBBCCWWWWCCBBK.', '.KBBBBBBBBBBBBK.', '.KBBCCBBCCBBCCK.', '.KBBBBBBBBBBBBK.', '.KBBCCBBCCBBCCK.', '.KBBBBBBBBBBBBK.', '.KBBCCBBCCBBCCK.', '.KBBBBBBBBBBBBK.', '.KBBBBKAAKBBBBK.', '.KBBBBKAAKBBBBK.', '.KKKKKKKKKKKKKK.', '................', '................', '................']
        ],
        shop: [
            ['..KKKKKKKKKKKK..', '.KRRWWAAWWAAWWK.', '.KRRWWAAWWAAWWK.', 'KKKKKKKKKKKKKKKK', '.KWWWWWWWWWWWWK.', '.KWKKKKKKKKKKWK.', '.KWKCCWWWWCCKWK.', '.KWKCCWWWWCCKWK.', '.KWKKKKKKKKKKWK.', '.KWWWWWWWWWWWWK.', '.KWWWKKKKKKWWWK.', '.KWWWKCCCCKWWWK.', '.KKKKKKKKKKKKKK.', '................', '................', '................'],
            ['..KKKKKKKKKKKK..', '.KAAWWRRWWRRWWK.', '.KAAWWRRWWRRWWK.', 'KKKKKKKKKKKKKKKK', '.KWWWWWWWWWWWWK.', '.KWKKKKKKKKKKWK.', '.KWKWWCCCCWWKWK.', '.KWKWWCCCCWWKWK.', '.KWKKKKKKKKKKWK.', '.KWWWWWWWWWWWWK.', '.KWWWKKKKKKWWWK.', '.KWWWKCCCCKWWWK.', '.KKKKKKKKKKKKKK.', '................', '................', '................']
        ],
        tower: [
            ['.......KK.......', '......KCCK......', '.....CKKKKC.....', '......KAAK......', '.....KRRRRK.....', '.....KWWWWK.....', '....KRRRRRRK....', '....KWWWWWWK....', '...KRRRRRRRRK...', '...KWWWWWWWWK...', '..KRRRRRRRRRRK..', '..KSSSKKKKSSSK..', '..KSSSKAAKSSSK..', '..KKKKKKKKKKKK..', '................', '................'],
            ['.....C....C.....', '......KWWK......', '....CCKKKKCC....', '......KAAK......', '.....KRRRRK.....', '.....KWWWWK.....', '....KRRRRRRK....', '....KWWWWWWK....', '...KRRRRRRRRK...', '...KWWWWWWWWK...', '..KRRRRRRRRRRK..', '..KSSSKKKKSSSK..', '..KSSSKAAKSSSK..', '..KKKKKKKKKKKK..', '................', '................']
        ],
        server: [
            ['..KKKKKKKKKKKK..', '.KDDDDDDDDDDDDK.', '.KDCCCCCCCCCCDK.', '.KDKGGGGGGGGKDK.', '.KDDDDDDDDDDDDK.', '.KDCCCCCCCCCCDK.', '.KDKAAAAAAAAKDK.', '.KDDDDDDDDDDDDK.', '.KDCCCCCCCCCCDK.', '.KDKGGGGGGGGKDK.', '.KDDDDDDDDDDDDK.', '.KKKKKKKKKKKKKK.', '..KKK......KKK..', '................', '................', '................'],
            ['..KKKKKKKKKKKK..', '.KDDDDDDDDDDDDK.', '.KDCCCCCCCCCCDK.', '.KDKAAAAAAAADKK.', '.KDDDDDDDDDDDDK.', '.KDCCCCCCCCCCDK.', '.KDKGGGGGGGGKDK.', '.KDDDDDDDDDDDDK.', '.KDCCCCCCCCCCDK.', '.KDKAAAAAAAAKDK.', '.KDDDDDDDDDDDDK.', '.KKKKKKKKKKKKKK.', '..KKK......KKK..', '................', '................', '................']
        ],
        castle: [
            ['.KK..KK..KK..KK.', '.KSSSKSSSKSSSKK.', '.KSSSSSSSSSSSSK.', '.KSKBBBBBBBBKSK.', '.KSKBWWWWWWBKSK.', '.KSSSSSSSSSSSSK.', 'KKSSSWWWWWWWSSKK', 'KSSSSKKKKKKSSSSK', 'KSSSSKTTTTKSSSSK', 'KSSSSKTTTTKSSSSK', 'KSSSSKTTTTKSSSSK', 'KKKKKKKKKKKKKKKK', '................', '................', '................', '................']
        ],
        torii: [
            ['.KKKKKKKKKKKKKK.', 'KRRRRRRRRRRRRRRK', '.KKKRRRRRRRRKKK.', '...KRRKAAKRRK...', 'KKKKKKKKKKKKKKKK', '...KRRK..KRRK...', '...KRRK..KRRK...', '...KRRK..KRRK...', '...KRRK..KRRK...', '...KRRK..KRRK...', '...KRRK..KRRK...', '...KRRK..KRRK...', '..KKKKK..KKKKK..', '................', '................', '................']
        ],
        chest_closed: [
            ['................', '..KKKKKKKKKKKK..', '.KTTTTTTTTTTTTK.', 'KTYYYYYYYYYYYYTK', 'KTTTTTTTTTTTTTTK', 'KKKKKKKAAKKKKKKK', 'KTTTTTKWWKTTTTTK', 'KTTTTTKKKKTTTTTK', 'KTTTTTTTTTTTTTTK', 'KTtTTTTTTTTTTtTK', 'KTtTTTTTTTTTTtTK', '.KKKKKKKKKKKKKK.', '................', '................', '................', '................']
        ],
        chest_open: [
            ['..KKKKKKKKKKKK..', '.KTTTTTTTTTTTTK.', 'KYYYYYYYYYYYYYYK', 'KKKKKKKKKKKKKKKK', 'KTTTTKAAAAKTTTTK', 'KTTTKAAAAAAKTTTK', 'KTTTTKWWWWKTTTTK', 'KKKKKKKAAKKKKKKK', 'KTTTTTTTTTTTTTTK', 'KTtTTTTTTTTTTtTK', 'KTtTTTTTTTTTTtTK', '.KKKKKKKKKKKKKK.', '................', '................', '................', '................']
        ],
        chest_gold: [
            ['.A..KKKKKKKK..A.', '..AKAAAAAAAAKA..', '.KAAYYYYYYYYAAK.', 'KKKKKKKKKKKKKKKK', 'KAAAKCCCCCCKAAAK', 'KAAKCCWWWWCCKAAK', 'KAAAKCCCCCCKAAAK', 'KKKKKKKAAKKKKKKK', 'KAAAAAAAAAAAAAAK', 'KOAAAAAAAAAAAAOK', 'KOAAAAAAAAAAAAOK', '.KKKKKKKKKKKKKK.', '................', '................', '................', '................'],
            ['A....KKKKKK....A', '.A.KAAAAAAAAK.A.', '..KAAWWWWWWAAK..', 'KKKKKKKKKKKKKKKK', 'KAAAKWWWWWWKAAAK', 'KAAKWWCCCCWWKAAK', 'KAAAKWWWWWWKAAAK', 'KKKKKKKAAKKKKKKK', 'KAAAAAAAAAAAAAAK', 'KOAAAAAAAAAAAAOK', 'KOAAAAAAAAAAAAOK', '.KKKKKKKKKKKKKK.', '................', '................', '................', '................']
        ],
        stone_seal: [
            ['..KKKKKKKKKKKK..', '.KDDDDSSSDDDDDK.', '.KDDSSSSSSSSDDK.', '.KDSRRRRRRRRSDK.', '.KDSRKKKKKKRSDK.', '.KDSRKRRRRKRSDK.', '.KDSRKRRRRKRSDK.', '.KDSRKKKKKKRSDK.', '.KDSRRRRRRRRSDK.', '.KDDSSSSSSSSDDK.', '.KDDDDSSSDDDDDK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................']
        ],
        gate_closed: [
            ['..KKKKKKKKKKKK..', '.KDDDDDDDDDDDDK.', '.KDRRKKKKKKRRDK.', '.KDRKRRRRRRKRDK.', '.KDRKRWWWWKRKDK.', '.KDRKRRRRRRKRDK.', '.KDRKRRRRRRKRDK.', '.KDRKRWWWWKRKDK.', '.KDRKRRRRRRKRDK.', '.KDRRKKKKKKRRDK.', '.KDDDDDDDDDDDDK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................']
        ],
        gate_open: [
            ['..KKKKKKKKKKKK..', '.KDDDDDDDDDDDDK.', '.KDKCCCCCCCCKDK.', '.KDKCWWWWWWCKDK.', '.KDKCWCCCCWCKDK.', '.KDKCWWWWWWCKDK.', '.KDKCWWWWWWCKDK.', '.KDKCWCCCCWCKDK.', '.KDKCWWWWWWCKDK.', '.KDKCCCCCCCCKDK.', '.KDDDDDDDDDDDDK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................'],
            ['..KKKKKKKKKKKK..', '.KDDDDDDDDDDDDK.', '.KDKGGGGGGGGKDK.', '.KDKGWWWWWWGKDK.', '.KDKGWGGGGWGKDK.', '.KDKGWWWWWWGKDK.', '.KDKGWWWWWWGKDK.', '.KDKGWGGGGWGKDK.', '.KDKGWWWWWWGKDK.', '.KDKGGGGGGGGKDK.', '.KDDDDDDDDDDDDK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................']
        ],
        truck: [
            ['................', '................', '.KKKKKKKKKK.....', '.KRRRRRRRRKKKK..', '.KRRRRRRRRKWWWK.', '.KRRRRRRRRKWWWK.', '.KRRRRRRRRKKKKK.', '.KRRRRRRRRRRRRK.', 'KKKKKKKKKKKKKKKK', '..KKK......KKK..', '.KSSSK....KSSSK.', '..KKK......KKK..', '................', '................', '................', '................'],
            ['................', '.KKKKKKKKKK.....', '.KRRRRRRRRKKKK..', '.KRRRRRRRRKWWWK.', '.KRRRRRRRRKWWWK.', '.KRRRRRRRRKKKKK.', '.KRRRRRRRRRRRRK.', 'KKKKKKKKKKKKKKKK', '..KKK......KKK..', '.KSSSK....KSSSK.', '..KKK......KKK..', '................', '................', '................', '................', '................']
        ],
        packet: [
            ['................', '................', '..KKKKKKKKKKKK..', '.KTTTTTTTTTTTTK.', '.KTYKKKKKKKKYTK.', '.KTTKYWWWWYKTTK.', '.KTTTKYAAYKTTTK.', '.KTTTTKKKKTTTTK.', '.KTTTTTTTTTTTTK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................', '................', '................'],
            ['................', '..C..........C..', '..KKKKKKKKKKKK..', '.KTTTTTTTTTTTTK.', '.KTYKKKKKKKKYTK.', '.KTTKYWWWWYKTTK.', '.KTTTKYAAYKTTTK.', '.KTTTTKKKKTTTTK.', '.KTTTTTTTTTTTTK.', '..KKKKKKKKKKKK..', '..C..........C..', '................', '................', '................', '................', '................']
        ],
        // --- つみべんキャラ 15種 (2コマ) ---
        penguin: [
            ['....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKWWWWKKKK..', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', '.KKKKKAAAAKKKKK.', '.KKKWWWWWWWWKKK.', 'KK.KWWCCCCWWK.KK', 'KK.KWWCCCCWWK.KK', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '....KK....KK....', '...AAA....AAA...', '................', '................'],
            ['.............C..', '....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKWWWWKKKK..', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', '.KKKKKAAAAKKKKK.', 'KK.KWWCCCCWWK.KK', '...KWWCCCCWWK...', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '...AAA....AAA...', '................', '................', '................']
        ],
        banana: [
            ['......KKKK......', '.....KAAAAK.....', '....KPPPPPPK....', '....KAAAAAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '..KKKAAAAAAKKK..', '.KAAKAAAAAAKAAK.', '.KAA.KAAAAK.AAK.', '.....KAAAAK.....', '.....KAAKAK.....', '.....KK..KK.....', '................', '................'],
            ['................', '......KKKK......', '.....KAAAAK.....', '....KPPPPPPK....', '....KAAAAAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '.KKKKAAKKAAKKKK.', 'KAAAKAAAAAAKAAAK', '.....KAAAAK.....', '.....KAAAAK.....', '....KK....KK....', '................', '................', '................']
        ],
        shiba: [
            ['..KK........KK..', '.KAAK......KAAK.', '.KAAKKKKKKKKAAK.', '.KAAAAAAAAAAAAK.', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KAAAAWWKKWWAAAAK', 'KAAAAWWWWWWAAAAK', '.KPPKKKKKKKKPPK.', '..KAAWWWWWWAAK..', '..KAAAAAAAAAAK..', '..KAAK....KAAK..', '..KKK......KKK..', '................', '................', '................'],
            ['................', '..KK........KK..', '.KAAK......KAAK.', '.KAAKKKKKKKKAAK.', '.KAAAAAAAAAAAAK.', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KAAAAWWKKWWAAAAK', 'KAAAAWWWWWWAAAAK', '.KPPKKKKKKKKPPK.', '..KAAWWWWWWAAK..', '.KAAK......KAAK.', '.KKK........KKK.', '................', '................', '................']
        ],
        chikuwa: [
            ['.....KKKKKK.....', '....KWWKKWWK....', '....KWWWWWWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '....KWWWWWWK....', '.....KKKKKK.....', '................', '................'],
            ['................', '.....KKKKKK.....', '....KWWKKWWK....', '....KWWWWWWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KWWWWWWK....', '.....KKKKKK.....', '................', '................']
        ],
        tako: [
            ['...........AA...', '..........AA....', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '.KPPPPPPPPPPPPK.', '.KAAWWAAAAWWAAK.', '.KAAWKAAAAKWAAK.', '.KAAAAAAAAAAAAK.', '.KAAAAAKKAAAAAK.', '..KAAAAAAAAAAK..', '...KAAAAAAAAK...', '....KKKKKKKK....', '................', '................', '................'],
            ['............AA..', '...........AA...', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '.KPPPPPPPPPPPPK.', '.KAAWWAAAAWWAAK.', '.KAAWKAAAAKWAAK.', '.KAAAAAAAAAAAAK.', '.KAAAAAKKAAAAAK.', '..KAAAAAAAAAAK..', '...KAAAAAAAAK...', '....KKKKKKKK....', '................', '................', '................']
        ],
        onigiri: [
            ['................', '................', '.......KK.......', '......KWWK......', '.....KWWWWK.....', '....KWWWWWWK....', '...KWWKWWKWWK...', '..KWWWWWWWWWWK..', '..KWWWWKKWWWWK..', '.KWWKKKKKKKKWWK.', '.KWWKKKKKKKKWWK.', '.KKKKKKKKKKKKKK.', '..KKKKKKKKKKKK..', '................', '................', '................'],
            ['................', '.......KK.......', '......KWWK......', '.....KWWWWK.....', '....KWWWWWWK....', '...KWWKWWKWWK...', '..KWWWWWWWWWWK..', '..KWWWWKKWWWWK..', '.KWWKKKKKKKKWWK.', '.KWWKKKKKKKKWWK.', '.KKKKKKKKKKKKKK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................']
        ],
        ham: [
            ['..KK........KK..', '.KAAK......KAAK.', '.KWWWWWWWWWWWWK.', '.KWWWWWPPWWWWWK.', 'KAAAAAAAAAAAAAAK', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KPPAAAAAAAAAAAPK', 'KPPAAAAWWAAAAPPK', '.KAAAAAWWAAAAAK.', '..KAAAAAAAAAAK..', '..KAAK....KAAK..', '..KKK......KKK..', '................', '................', '................'],
            ['................', '..KK........KK..', '.KAAK......KAAK.', '.KWWWWWWWWWWWWK.', '.KWWWWWPPWWWWWK.', 'KAAAAAAAAAAAAAAK', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KPPAAAAWWAAAAPPK', 'KPPAAAAWWAAAAPPK', '..KAAAAAAAAAAK..', '.KAAK......KAAK.', '.KKK........KKK.', '................', '................', '................']
        ],
        cat: [
            ['..KK........KK..', '.KWWK......KWWK.', '.KWWKKKKKKKKWWK.', '.KWWWWWWWWWWWWK.', 'KWWKKWWWWWWKKWWK', 'KWWKWWKWWKWWKWWK', 'KWWWWWWPPWWWWWWK', 'KWWKWWKKKKWWKWWK', '.KWWWWWWWWWWWWK.', '..KWWWWWWWWWWK..', '..KWWKWWWWKWWK..', '..KWWK....KWWK..', '..KKK......KKK..', '................', '................', '................'],
            ['.KWWK......KWWK.', '.KWWKKKKKKKKWWK.', '.KWWWWWWWWWWWWK.', 'KWWKKWWWWWWKKWWK', 'KWWKWWKWWKWWKWWK', 'KWWWWWWPPWWWWWWK', 'KWWKWWKKKKWWKWWK', '.KWWWWWWWWWWWWK.', '..KWWWWWWWWWWK..', '..KWWKWWWWKWWK..', '..KWWK....KWWK..', '..KKK......KKK..', '................', '................', '................', '................']
        ],
        wolf: [
            ['.KK..........KK.', '.KSSK......KSSK.', '.KSSKKKKKKKKSSK.', '.KSSSSSSSSSSSSK.', 'KSSWWSSSSSSWWSSK', 'KSSWKSSSSSSKWSSK', 'KSSSSWWKKWWSSSSK', 'KSSRRSSSSSSRRSSK', '.KSSKKKKKKKKSSK.', '..KSSCCCCCCSSK..', '..KSSSSSSSSSSK..', '..KSSK....KSSK..', '..KKK......KKK..', '................', '................', '................'],
            ['................', '.KK..........KK.', '.KSSK......KSSK.', '.KSSKKKKKKKKSSK.', '.KSSSSSSSSSSSSK.', 'KSSWWSSSSSSWWSSK', 'KSSWKSSSSSSKWSSK', 'KSSSSWWKKWWSSSSK', 'KSSRRSSSSSSRRSSK', '.KSSKKKKKKKKSSK.', '..KSSCCCCCCSSK..', '..KSSSSSSSSSSK..', '.KSSK......KSSK.', '.KKK........KKK.', '................', '................']
        ],
        eggplant: [
            ['......CCCC......', '.....CCCCCC.....', '....KKKKKKKK....', '...KVVVVVVVVK...', '..KVVVVVVVVVVK..', '..KVVWWVVWWVVK..', '..KVVWKVVKWVVK..', '..KVVVVVVVVVVK..', '..KVVVVKKVVVVK..', '..KVVVVVVVVVVK..', '...KVVVVVVVVK...', '....KKK..KKK....', '....KK....KK....', '................', '................', '................'],
            ['.....CCCCCC.....', '....KKKKKKKK....', '...KVVVVVVVVK...', '..KVVVVVVVVVVK..', '..KVVWWVVWWVVK..', '..KVVWKVVKWVVK..', '..KVVVVVVVVVVK..', '..KVVVVKKVVVVK..', '..KVVVVVVVVVVK..', '...KVVVVVVVVK...', '....KKK..KKK....', '....KK....KK....', '................', '................', '................', '................']
        ],
        broccoli: [
            ['....KKKKKKKK....', '..KKGGGGGGGGKK..', '.KGGGGGGGGGGGGK.', '.KGGKGGGGGGKGGK.', '.KGGGGGGGGGGGGK.', '..KKGGGGGGGGKK..', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '.....KK..KK.....', '....KK....KK....', '................', '................', '................'],
            ['..KKGGGGGGGGKK..', '.KGGGGGGGGGGGGK.', '.KGGKGGGGGGKGGK.', '.KGGGGGGGGGGGGK.', '..KKGGGGGGGGKK..', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '.....KK..KK.....', '....KK....KK....', '................', '................', '................', '................']
        ],
        robo: [
            ['......C..C......', '..WWW.CCCC.WWW..', '.WKKKWKKKKWKKKW.', '.KKKKKKKKKKKKKK.', '.KCCCCCCCCCCCCK.', '.KCWWCCCCCCWWCK.', '.KKKKKKWWKKKKKK.', '..KKKWWWWWWKKK..', '.C.KKKKKKKKKK.C.', 'CC.KKKCCCCKKK.CC', '...KKKKKKKKKK...', '...KKKK..KKKK...', '..KKKK....KKKK..', '................', '................', '................'],
            ['.....C....C.....', '..WWW.CCCC.WWW..', '.WKKKWKKKKWKKKW.', '.KKKKKKKKKKKKKK.', '.KCCCCCCCCCCCCK.', '.KCWWCCCCCCWWCK.', '.KKKKKKWWKKKKKK.', '..KKKWWWWWWKKK..', 'CC.KKKKKKKKKK.CC', '.C.KKKCCCCKKK.C.', '...KKKKKKKKKK...', '...KKKK..KKKK...', '..KKKK....KKKK..', '................', '................', '................']
        ],
        kyomu_god: [
            ['..AA.AAAAAA.AA..', '.A..AAAAAAAA..A.', '...KKKKKKKKKK...', '..KWWKKKKKKWWK..', '.KWWKWWKKWWKWWK.', '.KWWWWWWWWWWWWK.', '.KWWWWWPPWWWWWK.', 'PP.KKAAAAAAKK.AA', 'PP.KKAWWWWAKK.AA', '.P.KKAAAAAAKK.A.', '...KKKKKKKKKK...', '...KKKK..KKKK...', '..AAAA....AAAA..', '................', '................', '................'],
            ['.AA..AAAAAA..AA.', '..A.AAAAAAAA.A..', '...KKKKKKKKKK...', '..KWWKKKKKKWWK..', '.KWWKWWKKWWKWWK.', '.KWWWWWWWWWWWWK.', 'PP.KWWWPPWWWK.AA', 'PP.KKAAAAAAKK.AA', '...KKAWWWWAKK...', '...KKAAAAAAKK...', '...KKKKKKKKKK...', '..AAAA....AAAA..', '................', '................', '................', '................']
        ],
        bug_king: [
            ['..RR........RR..', '.KRRKKKKKKKKRRK.', '.KRRRRRRRRRRRRK.', 'KRRWWKKKKKKWWRRK', 'KRRWKRRRRRRKWRRK', 'KRRRRWWKKWWRRRRK', '.KRRKKKKKKKKRRK.', 'KKRRRRRRRRRRRRKK', 'KR.KRRAAAAKRR.RK', '....KRRRRRRK....', '...KRRK..KRRK...', '..KKK......KKK..', '................', '................', '................', '................'],
            ['................', '..RR........RR..', '.KRRKKKKKKKKRRK.', '.KRRRRRRRRRRRRK.', 'KRRWWKKKKKKWWRRK', 'KRRWKRRRRRRKWRRK', 'KRRRRWWKKWWRRRRK', 'KKRRKKKKKKKKRRKK', 'KR.KRRRRRRRRK.RK', '...KRRAAAAKRR...', '...KRRK..KRRK...', '..KKK......KKK..', '................', '................', '................', '................']
        ],
        dark_ram: [
            ['.VV..........VV.', '..KVVKKKKKKVVK..', '..KVVVVVVVVVVK..', '.KVVRRKKKKRRVVK.', '.KVVWKVVVVKWVVK.', '.KVVVVPPPPVVVVK.', '.KVVVKKKKKKVVVK.', 'KKVVVVVVVVVVVVKK', 'KV.KVVCCCCKVV.VK', '....KVVVVVVK....', '...KVVK..KVVK...', '..KKK......KKK..', '................', '................', '................', '................'],
            ['................', '.VV..........VV.', '..KVVKKKKKKVVK..', '..KVVVVVVVVVVK..', '.KVVRRKKKKRRVVK.', '.KVVWKVVVVKWVVK.', '.KVVVVPPPPVVVVK.', 'KKVVVKKKKKKVVVKK', 'KV.KVVVVVVVVK.VK', '...KVVCCCCKVV...', '...KVVK..KVVK...', '..KKK......KKK..', '................', '................', '................', '................']
        ]
    };

    const BIOMES = {
        island: {
            seaDeep: '#0369A1', seaMid: '#0284C7', seaShallow: '#22D3EE', wave: '#E0F2FE',
            g1: '#6EE7B7', g2: '#34D399', g3: '#10B981',
            coastHi: '#FEF08A', cliffTop: '#D97706', cliffBot: '#78350F',
            road: '#FDE68A', roadStone: '#FEF9C3', roadEdge: '#92400E',
            frame1: '#FDE68A', frame2: '#B45309', frameDk: '#451A03', gem: '#22D3EE'
        },
        pyramid: {
            seaDeep: '#0369A1', seaMid: '#0EA5E9', seaShallow: '#67E8F9', wave: '#E0F2FE',
            g1: '#FDE047', g2: '#F59E0B', g3: '#D97706',
            coastHi: '#FEF9C3', cliffTop: '#B45309', cliffBot: '#78350F',
            road: '#FEF3C7', roadStone: '#FFFFFF', roadEdge: '#92400E',
            frame1: '#FEF08A', frame2: '#D97706', frameDk: '#78350F', gem: '#F472B6'
        },
        town: {
            seaDeep: '#1D4ED8', seaMid: '#2563EB', seaShallow: '#60A5FA', wave: '#DBEAFE',
            g1: '#86EFAC', g2: '#4ADE80', g3: '#22C55E',
            coastHi: '#FEF9C3', cliffTop: '#B45309', cliffBot: '#78350F',
            road: '#E2E8F0', roadStone: '#F8FAFC', roadEdge: '#475569',
            frame1: '#FDE68A', frame2: '#B45309', frameDk: '#451A03', gem: '#38BDF8'
        },
        network: {
            seaDeep: '#0C4A6E', seaMid: '#0284C7', seaShallow: '#38BDF8', wave: '#E0F2FE',
            g1: '#5EEAD4', g2: '#2DD4BF', g3: '#0D9488',
            coastHi: '#ECFEFF', cliffTop: '#0369A1', cliffBot: '#082F49',
            road: '#FDE68A', roadStone: '#FFFFFF', roadEdge: '#0369A1',
            frame1: '#BAE6FD', frame2: '#0369A1', frameDk: '#082F49', gem: '#22D3EE'
        },
        edo: {
            seaDeep: '#075985', seaMid: '#0284C7', seaShallow: '#38BDF8', wave: '#E0F2FE',
            g1: '#BEF264', g2: '#84CC16', g3: '#65A30D',
            coastHi: '#FEF3C7', cliffTop: '#A16207', cliffBot: '#451A03',
            road: '#FDE047', roadStone: '#FEF9C3', roadEdge: '#854D0E',
            frame1: '#FDE68A', frame2: '#B45309', frameDk: '#451A03', gem: '#FACC15'
        },
        dungeon: {
            seaDeep: '#0B1120', seaMid: '#1E1B4B', seaShallow: '#312E81', wave: '#6366F1',
            g1: '#334155', g2: '#1E293B', g3: '#0F172A',
            coastHi: '#38BDF8', cliffTop: '#475569', cliffBot: '#0F172A',
            road: '#1E3A5F', roadStone: '#38BDF8', roadEdge: '#0EA5E9',
            frame1: '#FDE68A', frame2: '#7E22CE', frameDk: '#2E1065', gem: '#22D3EE'
        }
    };

    function drawSprite(ctx, key, x, y, px, tick = 0, opts = {}) {
        const frames = SPRITES[key] || SPRITES.banana;
        const rows = frames[tick % frames.length];
        if (!rows) return;
        const pal = opts.palette || DEFAULT_PAL;
        const bob = opts.bob ? ((tick % 2 === 0) ? -Math.max(1, Math.floor(px * 0.5)) : 0) : 0;
        if (opts.shadow) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
            ctx.beginPath();
            ctx.ellipse(x + 8 * px, y + 14.5 * px, 6 * px, 2 * px, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        if (opts.glow) {
            ctx.fillStyle = opts.glow;
            ctx.beginPath();
            ctx.arc(x + 8 * px, y + 8 * px + bob, 9.2 * px, 0, Math.PI * 2);
            ctx.fill();
        }
        for (let r = 0; r < rows.length; r++) {
            const line = rows[r];
            for (let c = 0; c < line.length; c++) {
                const ch = line[c];
                if (ch === '.') continue;
                const drawCol = opts.mirror ? (15 - c) : c;
                ctx.fillStyle = pal[ch] || '#0B0F19';
                ctx.fillRect(Math.round(x + drawCol * px), Math.round(y + r * px + bob), px, px);
            }
        }
        // 4表情オーバーレイ (normal / doya / kyomu / sleep)
        const mood = opts.mood || 'normal';
        const mx = Math.round(x);
        const my = Math.round(y + bob);
        const mp = Math.max(1, px);
        if (mood === 'doya') {
            const bright = (tick % 2 === 0);
            ctx.fillStyle = bright ? '#FEF08A' : '#FACC15';
            const sx = mx + 13 * mp;
            const sy = my + 1 * mp;
            ctx.fillRect(sx, sy - mp, mp, mp * 3);
            ctx.fillRect(sx - mp, sy, mp * 3, mp);
            ctx.fillStyle = bright ? '#FFFFFF' : '#FDE047';
            ctx.fillRect(mx + 2 * mp, my, mp, mp);
            ctx.fillRect(mx + 7 * mp, my - mp, mp, mp);
        } else if (mood === 'kyomu') {
            ctx.fillStyle = '#6366F1';
            ctx.fillRect(mx + 1 * mp, my, mp, mp * 4);
            ctx.fillRect(mx + 3 * mp, my, mp, mp * 3);
            ctx.fillRect(mx + 5 * mp, my, mp, mp * 2);
            ctx.fillStyle = '#38BDF8';
            const dy = (tick % 2 === 0) ? 0 : mp;
            ctx.fillRect(mx + 13 * mp, my + 5 * mp + dy, mp, mp * 2);
            ctx.fillStyle = '#E0F2FE';
            ctx.fillRect(mx + 13 * mp, my + 5 * mp + dy, mp, mp);
        } else if (mood === 'sleep') {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
            ctx.fillRect(mx + mp, my + 2 * mp, 14 * mp, 12 * mp);
            const zy = (tick % 2 === 0) ? 0 : -mp;
            ctx.fillStyle = '#E0F2FE';
            const zx = mx + 11 * mp;
            const zz = my + zy;
            ctx.fillRect(zx, zz, mp * 4, mp);
            ctx.fillRect(zx + mp * 2, zz + mp, mp, mp);
            ctx.fillRect(zx + mp, zz + mp * 2, mp, mp);
            ctx.fillRect(zx, zz + mp * 3, mp * 4, mp);
            if (tick % 2 === 1) {
                ctx.fillStyle = '#93C5FD';
                ctx.fillRect(zx - mp * 2, zz + mp * 2, mp * 2, mp);
                ctx.fillRect(zx - mp * 2, zz + mp * 4, mp * 2, mp);
            }
        }
    }

    function drawSfcFrame(ctx, w, h, frameSize = 14, biomeKey = 'island') {
        const b = BIOMES[biomeKey] || BIOMES.island;
        const f = frameSize;
        ctx.fillStyle = b.frameDk;
        ctx.fillRect(0, 0, w, f);
        ctx.fillRect(0, h - f, w, f);
        ctx.fillRect(0, 0, f, h);
        ctx.fillRect(w - f, 0, f, h);

        ctx.fillStyle = b.frame2;
        ctx.fillRect(2, 2, w - 4, f - 4);
        ctx.fillRect(2, h - f + 2, w - 4, f - 4);
        ctx.fillRect(2, 2, f - 4, h - 4);
        ctx.fillRect(w - f + 2, 2, f - 4, h - 4);

        ctx.fillStyle = b.frame1;
        ctx.fillRect(3, 3, w - 6, 3);
        ctx.fillRect(3, 3, 3, h - 6);
        ctx.fillRect(3, h - 6, w - 6, 2);
        ctx.fillRect(w - 6, 3, 2, h - 6);

        // 金鋲リベット
        for (let x = f + 20; x < w - f - 16; x += 42) {
            [4, h - f + 4].forEach((ry) => {
                ctx.fillStyle = b.frameDk;
                ctx.fillRect(x, ry, 6, 6);
                ctx.fillStyle = '#FEF9C3';
                ctx.fillRect(x + 1, ry + 1, 3, 3);
            });
        }
        for (let y = f + 20; y < h - f - 16; y += 42) {
            [4, w - f + 4].forEach((rx) => {
                ctx.fillStyle = b.frameDk;
                ctx.fillRect(rx, y, 6, 6);
                ctx.fillStyle = '#FEF9C3';
                ctx.fillRect(rx + 1, y + 1, 3, 3);
            });
        }

        // 四隅宝石
        const corners = [
            [1, 1],
            [w - f + 1, 1],
            [1, h - f + 1],
            [w - f + 1, h - f + 1]
        ];
        corners.forEach(([cx, cy]) => {
            ctx.fillStyle = b.frameDk;
            ctx.fillRect(cx - 1, cy - 1, f, f);
            ctx.fillStyle = b.gem;
            ctx.fillRect(cx + 1, cy + 1, f - 4, f - 4);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx + 3, cy + 3, 4, 4);
        });
    }

    function drawRoundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    /**
     * 汎用 16-bit ワールドマップCanvasコントローラ
     */
    function createWorldCanvas(canvasEl, initialConfig = {}) {
        const canvas = typeof canvasEl === 'string' ? document.getElementById(canvasEl) : canvasEl;
        if (!canvas) return null;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        let cfg = {
            biome: 'island',
            cols: 16,
            rows: 9,
            tile: 40,
            frame: 14,
            grid: null,
            decorations: [],
            cells: [],
            nodes: [],
            actors: [],
            streams: [],
            effects: [],
            bannerText: '',
            onNodeClick: null,
            onCellClick: null,
            ...initialConfig
        };

        let tick = 0;
        let phase = 0;
        let hoverTarget = null;
        let destroyed = false;

        const syncDimensions = () => {
            const targetW = cfg.cols * cfg.tile + cfg.frame * 2;
            const targetH = cfg.rows * cfg.tile + cfg.frame * 2;
            if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
            }
        };
        syncDimensions();

        const isLandTile = (c, r) => {
            if (!cfg.grid || !cfg.grid[r]) return true;
            const ch = cfg.grid[r][c];
            return ch !== undefined && ch !== '~';
        };

        const isRoadTile = (c, r) => {
            if (!cfg.grid || !cfg.grid[r]) return false;
            const ch = cfg.grid[r][c];
            return ch === '-' || ch === '|' || ch === '+' || ch === 'R';
        };

        const render = () => {
            if (destroyed) return;
            syncDimensions();
            const b = BIOMES[cfg.biome] || BIOMES.island;
            const T = cfg.tile;
            const F = cfg.frame;
            const W = canvas.width;
            const H = canvas.height;
            const spritePx = Math.max(2, Math.floor(T / 16));

            ctx.imageSmoothingEnabled = false;
            ctx.fillStyle = b.seaDeep;
            ctx.fillRect(0, 0, W, H);

            // 1. タイル描画（海波 & 陸上テクスチャ & 海岸崖）
            for (let r = 0; r < cfg.rows; r++) {
                for (let c = 0; c < cfg.cols; c++) {
                    const x = F + c * T;
                    const y = F + r * T;
                    const land = isLandTile(c, r);

                    if (!land) {
                        const nearLand = isLandTile(c - 1, r) || isLandTile(c + 1, r) || isLandTile(c, r - 1) || isLandTile(c, r + 1);
                        ctx.fillStyle = nearLand ? b.seaShallow : ((c + r) % 3 === 0 ? b.seaDeep : b.seaMid);
                        ctx.fillRect(x, y, T, T);
                        if ((c * 3 + r + tick) % 5 === 0) {
                            ctx.fillStyle = b.wave;
                            const wy = y + 8 + ((r * 7) % Math.max(8, T - 14));
                            ctx.fillRect(x + 6, wy, 10, 2);
                            ctx.fillRect(x + T - 16, wy + 7, 8, 2);
                        }
                    } else {
                        const shade = (c + r) % 4;
                        ctx.fillStyle = shade === 0 ? b.g1 : (shade === 3 ? b.g3 : b.g2);
                        ctx.fillRect(x, y, T, T);
                        // 細かいドット芝/石模様
                        if ((c + r * 2) % 3 === 0) {
                            ctx.fillStyle = b.g1;
                            ctx.fillRect(x + 6, y + 6, 4, 4);
                            ctx.fillRect(x + T - 12, y + T - 10, 4, 4);
                        }
                        // 上・左の海岸縁ハイライト
                        if (!isLandTile(c, r - 1)) {
                            ctx.fillStyle = b.coastHi;
                            ctx.fillRect(x, y, T, 4);
                        }
                        if (!isLandTile(c - 1, r)) {
                            ctx.fillStyle = b.coastHi;
                            ctx.fillRect(x, y, 4, T);
                        }
                        if (!isLandTile(c + 1, r)) {
                            ctx.fillStyle = b.cliffTop;
                            ctx.fillRect(x + T - 4, y, 4, T);
                        }
                        // 下の立体崖
                        if (!isLandTile(c, r + 1)) {
                            ctx.fillStyle = b.cliffTop;
                            ctx.fillRect(x, y + T - 8, T, 4);
                            ctx.fillStyle = b.cliffBot;
                            ctx.fillRect(x, y + T - 4, T, 4);
                        }
                    }

                    // 2. 道路 & 海上木橋
                    if (isRoadTile(c, r)) {
                        const bridge = !land;
                        const hasH = isRoadTile(c - 1, r) || isRoadTile(c + 1, r);
                        const hasV = isRoadTile(c, r - 1) || isRoadTile(c, r + 1);
                        const pad = Math.floor(T * 0.25);
                        if (bridge) {
                            ctx.fillStyle = '#78350F';
                            if (hasH || !hasV) ctx.fillRect(x, y + pad - 2, T, T - pad * 2 + 4);
                            if (hasV) ctx.fillRect(x + pad - 2, y, T - pad * 2 + 4, T);
                            ctx.fillStyle = '#D97706';
                            if (hasH || !hasV) {
                                ctx.fillRect(x, y + pad, T, T - pad * 2);
                                ctx.fillStyle = '#92400E';
                                for (let bx = 4; bx < T; bx += 8) ctx.fillRect(x + bx, y + pad, 2, T - pad * 2);
                            }
                            if (hasV) {
                                ctx.fillStyle = '#D97706';
                                ctx.fillRect(x + pad, y, T - pad * 2, T);
                                ctx.fillStyle = '#92400E';
                                for (let by = 4; by < T; by += 8) ctx.fillRect(x + pad, y + by, T - pad * 2, 2);
                            }
                        } else {
                            ctx.fillStyle = b.roadEdge;
                            if (hasH || !hasV) ctx.fillRect(x, y + pad - 2, T, T - pad * 2 + 4);
                            if (hasV || !hasH) ctx.fillRect(x + pad - 2, y, T - pad * 2 + 4, T);
                            ctx.fillStyle = b.road;
                            if (hasH || !hasV) ctx.fillRect(x, y + pad, T, T - pad * 2);
                            if (hasV || !hasH) ctx.fillRect(x + pad, y, T - pad * 2, T);
                            ctx.fillStyle = b.roadStone;
                            ctx.fillRect(x + pad + 4, y + pad + 4, 6, 4);
                            ctx.fillRect(x + T - pad - 10, y + T - pad - 8, 6, 4);
                        }
                    }
                }
            }

            // 2.5 時間帯ライティングオーバーレイ (evening: 夕焼け / night: 夜景ネオン)
            if (cfg.timeOfDay === 'evening') {
                ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
                ctx.fillRect(F, F, W - F * 2, H - F * 2);
            } else if (cfg.timeOfDay === 'night') {
                ctx.fillStyle = 'rgba(10, 16, 48, 0.42)';
                ctx.fillRect(F, F, W - F * 2, H - F * 2);
            }

            // 3. 通電/通信ストリームライン (光ドットアニメ)
            (cfg.streams || []).forEach((st) => {
                const x1 = F + (st.fromCol + 0.5) * T;
                const y1 = F + (st.fromRow + 0.5) * T;
                const x2 = F + (st.toCol + 0.5) * T;
                const y2 = F + (st.toRow + 0.5) * T;
                ctx.save();
                ctx.strokeStyle = st.bgColor || 'rgba(34, 211, 238, 0.28)';
                ctx.lineWidth = st.width || 4;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();

                const steps = 4;
                const offset = (phase % 20) / 20;
                ctx.fillStyle = st.color || '#FACC15';
                for (let i = 0; i < steps; i++) {
                    const t = (i / steps + offset) % 1;
                    const px = x1 + (x2 - x1) * t;
                    const py = y1 + (y2 - y1) * t;
                    ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 5, 5);
                }
                ctx.restore();
            });

            // 4. 風景・固定装飾スプライト
            (cfg.decorations || []).forEach((d) => {
                const dx = F + d.col * T + Math.floor((T - 16 * spritePx) / 2);
                const dy = F + d.row * T + Math.floor((T - 16 * spritePx) / 2);
                drawSprite(ctx, d.sprite, dx, dy, spritePx, tick, {
                    shadow: true,
                    glow: d.glow || null
                });
                if (d.label) {
                    ctx.font = 'bold 10px "M PLUS Rounded 1c", sans-serif';
                    ctx.textAlign = 'center';
                    const lw = ctx.measureText(d.label).width + 8;
                    const lx = F + (d.col + 0.5) * T - lw / 2;
                    const ly = F + (d.row + 1) * T - 13;
                    ctx.fillStyle = 'rgba(6, 12, 28, 0.85)';
                    ctx.fillRect(lx, ly, lw, 13);
                    ctx.fillStyle = d.labelColor || '#FEF08A';
                    ctx.fillText(d.label, F + (d.col + 0.5) * T, ly + 10);
                }
            });

            // 5. 区画グリッドセル (都市建設 / 配列番地 / 宝箱石室 等)
            (cfg.cells || []).forEach((cell, idx) => {
                const spanW = (cell.colSpan || 1) * T;
                const spanH = (cell.rowSpan || 1) * T;
                const cx = F + cell.col * T + 2;
                const cy = F + cell.row * T + 2;
                const cw = spanW - 4;
                const ch = spanH - 4;
                const isHover = hoverTarget && hoverTarget.type === 'cell' && hoverTarget.index === idx;

                if (cell.bgTint) {
                    ctx.fillStyle = cell.bgTint;
                    ctx.fillRect(cx, cy, cw, ch);
                }
                if (cell.shieldAura) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
                    ctx.fillRect(cx + 1, cy + 1, cw - 2, ch - 2);
                    ctx.strokeStyle = tick % 2 === 0 ? '#22D3EE' : '#A5F3FC';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(cx + 3, cy + 3, cw - 6, ch - 6);
                    ctx.restore();
                }
                ctx.strokeStyle = isHover ? '#FACC15' : (cell.borderColor || 'rgba(255, 255, 255, 0.36)');
                ctx.lineWidth = (cell.highlight || isHover) ? 3 : 1.5;
                ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);

                if (cell.pulseGuide) {
                    ctx.save();
                    ctx.fillStyle = tick % 2 === 0 ? 'rgba(250, 204, 21, 0.22)' : 'rgba(250, 204, 21, 0.09)';
                    ctx.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
                    ctx.strokeStyle = tick % 2 === 0 ? '#FEF08A' : '#FACC15';
                    ctx.lineWidth = 2.5;
                    ctx.setLineDash([5, 3]);
                    ctx.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4);
                    ctx.restore();
                }

                if (cell.sprite) {
                    const pxScale = cell.scale || spritePx;
                    const sx = F + cell.col * T + Math.floor((spanW - 16 * pxScale) / 2);
                    const sy = F + cell.row * T + Math.floor((spanH - 16 * pxScale) / 2) - (cell.label ? 4 : 0);
                    drawSprite(ctx, cell.sprite, sx, sy, pxScale, tick, {
                        shadow: true,
                        glow: cell.glow || null,
                        bob: Boolean(cell.bob)
                    });
                }

                if (cell.queueDots && cell.queueDots > 0) {
                    const cnt = Math.min(6, cell.queueDots);
                    const startQx = cx + 4;
                    const qy = cy + ch - 23;
                    for (let qi = 0; qi < cnt; qi++) {
                        const qx = startQx + qi * 8;
                        ctx.fillStyle = '#0B0F19';
                        ctx.fillRect(qx, qy, 6, 7);
                        ctx.fillStyle = qi % 2 === 0 ? '#FACC15' : '#38BDF8';
                        ctx.fillRect(qx + 1, qy + 1, 4, 5);
                    }
                }

                if (cell.badge) {
                    ctx.font = 'bold 10px "JetBrains Mono", monospace';
                    ctx.textAlign = 'left';
                    const bw = ctx.measureText(cell.badge).width + 8;
                    ctx.fillStyle = cell.badgeBg || 'rgba(11, 20, 48, 0.9)';
                    ctx.fillRect(cx + 2, cy + 2, bw, 14);
                    ctx.fillStyle = cell.badgeColor || '#22D3EE';
                    ctx.fillText(cell.badge, cx + 6, cy + 12);
                }

                if (cell.alertText) {
                    ctx.font = 'bold 10px "M PLUS Rounded 1c", sans-serif';
                    ctx.textAlign = 'center';
                    const aw = Math.min(cw + 12, ctx.measureText(cell.alertText).width + 10);
                    const ax = cx + (cw - aw) / 2;
                    const ay = cy - 4;
                    drawRoundRect(ctx, ax, ay, aw, 15, 5);
                    ctx.fillStyle = cell.alertBg || '#EF4444';
                    ctx.fill();
                    ctx.strokeStyle = '#0B0F19';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.fillStyle = cell.alertColor || '#FFFFFF';
                    ctx.fillText(cell.alertText, cx + cw / 2, ay + 11);
                }

                if (cell.label) {
                    ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
                    ctx.textAlign = 'center';
                    const lw = Math.min(cw - 4, ctx.measureText(cell.label).width + 8);
                    const lx = cx + (cw - lw) / 2;
                    const ly = cy + ch - 15;
                    ctx.fillStyle = 'rgba(7, 13, 30, 0.88)';
                    ctx.fillRect(lx, ly, lw, 14);
                    ctx.fillStyle = cell.labelColor || '#F8FAFC';
                    ctx.fillText(cell.label, cx + cw / 2, ly + 11);
                }
            });

            // 6. SFCコース / ステージノード (丸メダル＋NEXTバッジ)
            (cfg.nodes || []).forEach((n, idx) => {
                const nx = F + (n.col + 0.5) * T;
                const ny = F + (n.row + 0.5) * T;
                const radius = Math.floor(T * 0.34);
                const isHover = hoverTarget && hoverTarget.type === 'node' && hoverTarget.index === idx;
                const isSel = Boolean(n.selected);

                if (isSel || isHover) {
                    ctx.save();
                    ctx.strokeStyle = isSel ? '#FEF08A' : '#38BDF8';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(nx, ny, radius + 5, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                let fillA = '#0284C7';
                let fillB = '#0369A1';
                if (n.status === 'clear') { fillA = '#22C55E'; fillB = '#15803D'; }
                else if (n.status === 'locked') { fillA = '#475569'; fillB = '#1E293B'; }
                else if (n.status === 'boss') { fillA = '#EF4444'; fillB = '#991B1B'; }
                else if (n.color) { fillA = n.color; fillB = '#0F172A'; }

                // ドット影
                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                ctx.beginPath();
                ctx.arc(nx, ny + 3, radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = fillB;
                ctx.beginPath();
                ctx.arc(nx, ny, radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = fillA;
                ctx.beginPath();
                ctx.arc(nx, ny - 1, radius - 2, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(nx, ny, radius, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = '#FFFFFF';
                ctx.font = '900 13px "JetBrains Mono", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(n.num ?? (idx + 1)), nx, ny + 0.5);
                ctx.textBaseline = 'alphabetic';

                if (n.status === 'clear') {
                    ctx.fillStyle = '#FACC15';
                    ctx.strokeStyle = '#0B0F19';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(nx + radius - 2, ny - radius + 2, 6, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }

                if (n.status === 'next') {
                    const dy = (tick % 2 === 0) ? -2 : 0;
                    const bw = 34;
                    const bx = nx - bw / 2;
                    const by = ny - radius - 17 + dy;
                    drawRoundRect(ctx, bx, by, bw, 14, 4);
                    ctx.fillStyle = '#FACC15';
                    ctx.fill();
                    ctx.strokeStyle = '#78350F';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.fillStyle = '#1E1B4B';
                    ctx.font = '900 9px "JetBrains Mono", sans-serif';
                    ctx.fillText('NEXT', nx, by + 10);
                }

                if (n.label) {
                    ctx.font = 'bold 10px "M PLUS Rounded 1c", sans-serif';
                    const lw = ctx.measureText(n.label).width + 8;
                    const lx = nx - lw / 2;
                    const ly = ny + radius + 3;
                    ctx.fillStyle = 'rgba(6, 12, 28, 0.85)';
                    ctx.fillRect(lx, ly, lw, 13);
                    ctx.fillStyle = isSel ? '#FEF08A' : '#E2E8F0';
                    ctx.fillText(n.label, nx, ly + 10);
                }
            });

            // 7. スムーズ移動アクター (主役・相棒・飛脚・パケット・敵)
            (cfg.actors || []).forEach((ac) => {
                if (typeof ac.targetCol === 'number') {
                    const dc = ac.targetCol - ac.col;
                    ac.col = Math.abs(dc) < 0.08 ? ac.targetCol : ac.col + dc * 0.22;
                }
                if (typeof ac.targetRow === 'number') {
                    const dr = ac.targetRow - ac.row;
                    ac.row = Math.abs(dr) < 0.08 ? ac.targetRow : ac.row + dr * 0.22;
                }
                const pxScale = ac.scale || spritePx;
                const ax = F + ac.col * T + Math.floor((T - 16 * pxScale) / 2);
                const ay = F + ac.row * T + Math.floor((T - 16 * pxScale) / 2);
                drawSprite(ctx, ac.sprite, ax, ay, pxScale, tick, {
                    shadow: true,
                    bob: ac.bob !== false,
                    mirror: Boolean(ac.mirror),
                    glow: ac.glow || null
                });
                if (ac.bubble) {
                    ctx.font = 'bold 10px "M PLUS Rounded 1c", sans-serif';
                    const bw = ctx.measureText(ac.bubble).width + 10;
                    const bx = F + (ac.col + 0.5) * T - bw / 2;
                    const by = ay - 16;
                    drawRoundRect(ctx, bx, by, bw, 15, 5);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fill();
                    ctx.strokeStyle = '#0F172A';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.fillStyle = '#0F172A';
                    ctx.textAlign = 'center';
                    ctx.fillText(ac.bubble, F + (ac.col + 0.5) * T, by + 11);
                }
            });

            // 8. スパーク / 得点エフェクト
            cfg.effects = (cfg.effects || []).filter(ef => ef.ttl > 0);
            cfg.effects.forEach((ef) => {
                ef.ttl--;
                const ex = F + (ef.col + 0.5) * T;
                const ey = F + (ef.row + 0.5) * T - (20 - ef.ttl) * 0.8;
                ctx.save();
                ctx.globalAlpha = Math.max(0.15, ef.ttl / 20);
                ctx.fillStyle = ef.color || '#FACC15';
                ctx.font = '900 13px "M PLUS Rounded 1c", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(ef.label || '✨', ex, ey);
                ctx.restore();
            });

            // 9. マップ上部左バナー (任意)
            if (cfg.bannerText) {
                ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
                const bw = ctx.measureText(cfg.bannerText).width + 18;
                drawRoundRect(ctx, F + 8, F + 6, bw, 22, 6);
                ctx.fillStyle = 'rgba(7, 13, 30, 0.88)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.fillStyle = '#FEF08A';
                ctx.textAlign = 'left';
                ctx.fillText(cfg.bannerText, F + 17, F + 21);
            }

            // 10. SFC 金鋲＆四隅シアン宝石フレーム
            drawSfcFrame(ctx, W, H, F, cfg.biome);
        };

        const getHitTarget = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return null;
            const x = (clientX - rect.left) * (canvas.width / rect.width);
            const y = (clientY - rect.top) * (canvas.height / rect.height);
            const T = cfg.tile;
            const F = cfg.frame;

            // ノード優先判定
            for (let i = (cfg.nodes || []).length - 1; i >= 0; i--) {
                const n = cfg.nodes[i];
                const nx = F + (n.col + 0.5) * T;
                const ny = F + (n.row + 0.5) * T;
                if (Math.hypot(x - nx, y - ny) <= T * 0.52) {
                    return { type: 'node', index: i, item: n };
                }
            }
            // セル判定
            for (let i = 0; i < (cfg.cells || []).length; i++) {
                const cell = cfg.cells[i];
                const cx = F + cell.col * T;
                const cy = F + cell.row * T;
                const cw = (cell.colSpan || 1) * T;
                const ch = (cell.rowSpan || 1) * T;
                if (x >= cx && x <= cx + cw && y >= cy && y <= cy + ch) {
                    return { type: 'cell', index: i, item: cell };
                }
            }
            return null;
        };

        canvas.addEventListener('pointermove', (e) => {
            hoverTarget = getHitTarget(e.clientX, e.clientY);
            canvas.style.cursor = hoverTarget ? 'pointer' : 'default';
        });

        canvas.addEventListener('pointerleave', () => {
            hoverTarget = null;
        });

        canvas.addEventListener('click', (e) => {
            const hit = getHitTarget(e.clientX, e.clientY);
            if (!hit) return;
            if (hit.type === 'node' && typeof cfg.onNodeClick === 'function') {
                cfg.onNodeClick(hit.item, hit.index);
            } else if (hit.type === 'cell' && typeof cfg.onCellClick === 'function') {
                cfg.onCellClick(hit.item, hit.index);
            }
        });

        const timer = setInterval(() => {
            if (destroyed) return;
            if (canvas.offsetParent === null) return; // 非表示スクリーンでは省電力スキップ
            phase++;
            if (phase % 6 === 0) tick = (tick + 1) % 2;
            render();
        }, 70);

        render();

        return {
            render,
            setConfig(next = {}) {
                const prevActors = cfg.actors || [];
                cfg = { ...cfg, ...next };
                // 既存アクター位置を維持してスムーズに目標へ歩かせる場合に対応
                if (next.preserveActors && Array.isArray(next.actors)) {
                    next.actors.forEach((na) => {
                        const old = prevActors.find(a => a.id && a.id === na.id);
                        if (old) {
                            na.col = old.col;
                            na.row = old.row;
                        }
                    });
                }
                render();
            },
            setActorTarget(id, col, row, instant = false) {
                const ac = (cfg.actors || []).find(a => a.id === id);
                if (!ac) return;
                ac.targetCol = col;
                ac.targetRow = row;
                if (instant) {
                    ac.col = col;
                    ac.row = row;
                }
                render();
            },
            triggerEffect(col, row, color = '#FACC15', label = '✨') {
                cfg.effects = cfg.effects || [];
                cfg.effects.push({ col, row, color, label, ttl: 20 });
                render();
            },
            destroy() {
                destroyed = true;
                clearInterval(timer);
            }
        };
    }

    /**
     * アイコン枠(48px)などに1体だけライブ2コマ描画
     */
    function bindMiniSpriteCanvas(canvasEl, getSpriteKey) {
        const cv = typeof canvasEl === 'string' ? document.getElementById(canvasEl) : canvasEl;
        if (!cv) return null;
        const ctx = cv.getContext('2d');
        if (!ctx) return null;
        let tick = 0;

        const draw = () => {
            const key = typeof getSpriteKey === 'function' ? getSpriteKey() : getSpriteKey;
            const w = cv.width || 44;
            const h = cv.height || 44;
            ctx.clearRect(0, 0, w, h);
            const px = Math.max(1, Math.floor(w / 18));
            const ox = Math.floor((w - 16 * px) / 2);
            const oy = Math.floor((h - 16 * px) / 2);
            drawSprite(ctx, key || 'banana', ox, oy, px, tick, { bob: true });
        };
        draw();
        const timer = setInterval(() => {
            if (cv.offsetParent === null) return;
            tick = (tick + 1) % 2;
            draw();
        }, 480);

        return {
            redraw: draw,
            destroy: () => clearInterval(timer)
        };
    }

    /**
     * 右カラムのインライン相棒カード (♥ なでる) バインダー
     */
    function bindInlinePartner({
        canvasId,
        petBtnId,
        msgElId,
        subElId,
        charKey = 'banana',
        storageKey = 'lpw_partner_hearts',
        quotes = [
            'よしよし！低燃費でもやる気アップだぞ！',
            'なでなでありがとう！次の問題も一撃だ！',
            'この16-bitドットの世界、落ち着くぞ…'
        ],
        soundGetter = null
    }) {
        const cv = document.getElementById(canvasId);
        const petBtn = document.getElementById(petBtnId);
        const msgEl = msgElId ? document.getElementById(msgElId) : null;
        const subEl = subElId ? document.getElementById(subElId) : null;
        let hearts = 0;
        try {
            hearts = Number(localStorage.getItem(storageKey) || 0) || 0;
        } catch (_) {}

        const updateSub = () => {
            if (!subEl) return;
            const lv = hearts >= 10 ? 'MAX' : (hearts >= 6 ? '3' : (hearts >= 3 ? '2' : '1'));
            subEl.textContent = `Lv.${lv} ♥ ${hearts}`;
        };
        updateSub();

        const mini = bindMiniSpriteCanvas(cv, () => (hearts >= 12 ? 'kyomu_god' : charKey));

        const onPet = () => {
            hearts++;
            try { localStorage.setItem(storageKey, String(hearts)); } catch (_) {}
            updateSub();
            const snd = typeof soundGetter === 'function' ? soundGetter() : null;
            if (snd && typeof snd.playSuccess === 'function') snd.playSuccess();
            else if (snd && typeof snd.playClick === 'function') snd.playClick();
            if (msgEl && quotes.length) {
                msgEl.textContent = quotes[hearts % quotes.length];
            }
            if (mini) mini.redraw();
        };

        if (petBtn) petBtn.addEventListener('click', onPet);
        if (cv) cv.addEventListener('click', onPet);

        return {
            getHearts: () => hearts,
            setSpeech: (text) => { if (msgEl) msgEl.textContent = text; },
            pet: onPet
        };
    }

    const MOODS = ['normal', 'doya', 'kyomu', 'sleep'];
    SPRITES.hamster = SPRITES.ham;

    window.LegoPixelWorld = {
        PAL: DEFAULT_PAL,
        SPRITES,
        BIOMES,
        MOODS,
        drawSprite,
        drawSfcFrame,
        createWorldCanvas,
        bindMiniSpriteCanvas,
        bindInlinePartner
    };
})();
