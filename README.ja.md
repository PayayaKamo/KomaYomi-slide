# KomaYomi Slide

[エディター](https://payayakamo.github.io/KomaYomi-slide/?lang=ja) · [ウェブプレーヤー](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=ja) · [使い方](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=ja) · [English](README.md) · [简体中文](README.zh-CN.md)

マンガのコマを順にたどりながら、作品を紹介したり、訳文を解説したりできるウェブアプリです。人物の表情に寄る途中で縦書きのセリフを一文字ずつ表示し、読み終えたところで次のコマに進めます。動画への書き出しにも対応しています。

[受け取ったプロジェクトを開く](docs/watch.ja.md) · [4 カットのシーンを作る](docs/guide.ja.md#4-カットのシーンを作る) · [翻訳版の画像を対応付ける](docs/guide.ja.md#翻訳版の画像を対応付ける) · [ブラウザーと端末の互換性](docs/platforms.ja.md)

![KomaYomi Slide の編集画面に並ぶ原稿、カメラ枠、絵コンテ](docs/images/editor.webp)

## 作品を選んで再生する

カメラに合わせて日本語版を読み進めます。途中で言語を切り替えると、中国語版や英語版の同じコマを見比べられます。最後まで読むと次の言語で最初のコマに戻ります。

| サンプル | 話数 | ページ数 | 3 言語で再生 | 中国語訳付き | 英訳付き |
| --- | --- | --- | --- | --- | --- |
| `gochiusa-14` | 172 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=ja) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=ja&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=ja&read=en) |
| `oomuroke-08` | 106 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=ja) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=ja&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=ja&read=en) |
| `yuruyuri-24` | 199 | 14 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=ja) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=ja&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=ja&read=en) |

編集用ファイルを保存するには、[ウェブプレーヤー](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=ja) で **再生順** を選び、各作品の横にある **.kys** のダウンロードアイコンを押します。選んだ言語と順序で保存されます。

1. エディターを初めて開くと `gochiusa-14` が表示されます。作業中の下書きがあれば `.kys` に保存してから、プロジェクト名の横のメニューで **サンプルを開く** を選びます。
2. コマを選び、**JA**、**ZH**、**EN** で各版を見比べます。印刷されたセリフは画像の一部です。追加したテキストレイヤーは編集できます。
3. **P** でそのカットからプレビューします。移動中に **K** で一時停止して言語を切り替えると、対応する位置でカメラが止まったままになります。
4. **プレゼン**（**Shift+P**）で選択中のカットから始められます。横の矢印から現在のカット、ページの先頭、プロジェクトの先頭のいずれかを選び、手動と自動を指定できます。再生中に **G** を押すと名前、番号、ページでカットを探せます。全画面では **Tab** キーか画面の上端または下端のタップで操作パネルが開きます。

作品のクレジット、訳文、サンプルの作成方法は [サンプルの出典と注意点](docs/artwork.ja.md) をご覧ください。

## 制作と共有

画像、ZIP、CBZ を読み込むと、各ページに全体を映すカットができます。見せたい部分を枠で囲み、絵コンテのサムネイルをドラッグして順序を変えます。移動の軌跡、速度の変化、停止時間、画面比率を調整できます。ページの切り替えにはフェードも使えます。

日本語版のカットを作ったら、**翻訳版の画像を追加** で中国語版や英語版の画像をファイル名とページ番号で対応付けます。サムネイルを照合し、未割り当ての画像を手動で指定します。抜けているページには原画を使えます。

**翻訳枠**（**B**）でセリフを囲み、訳文を入力します。手動再生ではクリックで訳文を表示し、もう一度クリックすると次に進みます。**言語を追加** で日本語と同じカメラワークを使って訳文を見せることもできます。

訳文は自分で入力するか、リーダーの翻訳ノートから読み込みます。縦書きと横書きを切り替え、背景色や文字の表示方法を設定できます。プレーヤーと動画の書き出しには同じ描画処理を使います。

**書き出し → 書き出し範囲** で、現在のカット、現在のページ、1 言語分の全カット、または指定したカット範囲をプレビューし、別の `.kys` か動画として保存できます。元の下書きはそのまま残ります。

| 形式 | 用途 |
| --- | --- |
| スライドプロジェクト `.kys` | 原画、編集可能なテキスト、カメラの動き、時間設定を保存します。ファイルを[プレーヤーのリンク](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=ja)と一緒に送ってください。 |
| リーダー用 `.mnproj` | [KomaYomi Online](https://payayakamo.github.io/KomaYomi-online/) などで読める形式です。カットはコマ、訳文は翻訳ノートになります。アニメーションは別途 `.kys` で保存してください。 |
| 動画 | ブラウザーの対応状況に応じて音声なしの MP4 または WebM を作成します。長辺は 1280 または 1920 ピクセルです。 |

Slide はファイルの中身から形式を判別します。複数の対応言語の画像を含む `.mnproj` では、既定で **複数言語を連動** が選ばれます。翻訳ノートを取り込むには画像の言語を一つ選びます。参照形式の場合は先にリーダーで画像を再接続し、パッケージ化してください。詳しくは [リーダーとの連携](docs/reader.ja.md) をご覧ください。

## 端末とデータ

初期表示は英語です。日本語、簡体字中国語に切り替えられます。Windows、macOS、Linux、Android、iOS、HarmonyOS NEXT の現行ブラウザー向けに設計したウェブアプリです。インストール、全画面表示、フォント、動画書き出しの対応状況はブラウザーによって異なります。複数のデスクトップブラウザーとタッチ操作のシミュレーションで検証しています。発表前に実機でお試しください。

ファイルは端末内で処理されます。公開サイトの読み込みが完了すると、アプリ、ガイド、サンプルがオフライン用に保存されます。同じブラウザーの同じプロファイルに保存できる下書きは一つです。**定期的に .kys をダウンロードしてください。** サイトデータの消去で下書きが失われることがあります。プレーヤーでの閲覧中は、編集への切り替えを承認するまで下書きは変わりません。

リンクにはプロジェクトは含まれません。プロジェクトにはカメラ枠の外の原画も含まれます。選んだ範囲だけを見せたいときは動画を共有してください。

## ガイドと開発

[はじめにとショートカット](docs/guide.ja.md) · [再生と動画](docs/playback.ja.md) · [リーダーとの連携](docs/reader.ja.md) · [プロジェクト形式と制限](docs/format.ja.md)

Node.js 24 以降で `npm ci`、`npm run dev` の順に実行します。テストは `npm test` と `npm run e2e`、本番用のビルドと確認には `npm run build` と `npm run preview` を使います。`npm run sample` で `docs/images/editor.webp` を更新し、各話の `.kys` を `examples/` に作成できます。構成と公開方法は[開発ガイド](README.md#develop-locally)をご覧ください。
