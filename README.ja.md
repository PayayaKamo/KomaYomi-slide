# KomaYomi Slide

[エディター](https://payayakamo.github.io/KomaYomi-slide/?lang=ja) · [ウェブプレーヤー](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=ja) · [使い方](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=ja) · [English](README.md) · [简体中文](README.zh-CN.md)

マンガのコマを順にたどりながら、作品を紹介したり、訳文を解説したりできるウェブアプリです。人物の表情に寄る途中で縦書きのセリフを一文字ずつ表示し、読み終えたところで次のコマに進めます。動画への書き出しにも対応しています。

![KomaYomi Slide の編集画面に並ぶ原稿、カメラ枠、絵コンテ](docs/images/editor.webp)

## 作品を選んで再生する

まず日本語の原稿をコマ順にたどります。訳文に切り替わるたびに冒頭に戻り、吹き出しの原文を隠します。カメラの動きに合わせて、縦書きの中国語簡体字訳や横書きの英訳が現れます。表のリンクから再生できます。

| サンプル | 話数 | ページ数 | 3 言語で再生 | 中国語訳付き | 英訳付き |
| --- | --- | --- | --- | --- | --- |
| `gochiusa-14` | 172 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=ja) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=ja&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=ja&read=en) |
| `oomuroke-08` | 106 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=ja) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=ja&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=ja&read=en) |
| `yuruyuri-24` | 199 | 14 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=ja) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=ja&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=ja&read=en) |

編集用ファイルを保存するには、[ウェブプレーヤー](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=ja) で **再生順** を選び、各作品の横にある **.kys** のダウンロードアイコンを押します。選んだ言語と順序で保存されます。

1. エディターを初めて開くと `gochiusa-14` が表示されます。作業中の下書きがあれば `.kys` に保存してから、プロジェクト名の横のメニューで **サンプルを開く** を選びます。
2. セリフがあるコマを選びます。エディターの **JA**、**ZH**、**EN** で同じコマを見比べられます。原文は画像の一部です。訳文はダブルクリックで編集できます。
3. カメラ枠の角をドラッグして **P** を押すと、そのカットから確認できます。プレーヤーで言語を選ぶと、その言語の **最初のカット** に戻ります。
4. **プレゼン** を選ぶと、各カットで再生が止まります。解説が終わったらクリック、キー操作、スワイプで次に進みます。

作品のクレジット、訳文、サンプルの作成方法は [サンプルの出典と注意点](docs/artwork.ja.md) をご覧ください。

## 制作と共有

画像、ZIP、CBZ を読み込むと、各ページに全体を映すカットができます。見せたい部分を枠で囲み、絵コンテのサムネイルをドラッグして順序を変えます。移動の軌跡、速度の変化、停止時間、画面比率を調整できます。ページの切り替えにはフェードも使えます。

プロジェクトメニューの **言語を追加** で日本語のカメラワークを中国語訳や英訳にも使えます。**原文を隠す** をオンにすると、吹き出しを空白にしてから訳文を表示できます。

訳文は自分で入力するか、リーダーの翻訳ノートから読み込みます。縦書きと横書きを切り替え、背景色や文字の表示方法を設定できます。プレーヤーと動画の書き出しには同じ描画処理を使います。

| 形式 | 用途 |
| --- | --- |
| スライドプロジェクト `.kys` | 原画、編集可能なテキスト、カメラの動き、時間設定を保存します。ファイルを[プレーヤーのリンク](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=ja)と一緒に送ってください。 |
| リーダー用 `.mnproj` | [KomaYomi Online](https://payayakamo.github.io/KomaYomi-online/) などで読める形式です。カットはコマ、訳文は翻訳ノートになります。アニメーションは別途 `.kys` で保存してください。 |
| 動画 | ブラウザーの対応状況に応じて音声なしの MP4 または WebM を作成します。長辺は 1280 または 1920 ピクセルです。 |

Slide はアーカイブの中身から形式を判別します。画像入りの `.mnproj` を開くときは、画像の言語を一つ選びます。翻訳ノートを取り込むかどうかも選べます。参照形式の場合は、先にリーダーで画像を再接続してパッケージ化してください。

## 端末とデータ

初期表示は英語です。日本語、簡体字中国語に切り替えられます。Windows、macOS、Linux、Android、iOS、HarmonyOS NEXT の現行ブラウザー向けに設計したウェブアプリです。インストール、全画面表示、フォント、動画書き出しの対応状況はブラウザーによって異なります。複数のデスクトップブラウザーとタッチ操作のシミュレーションで検証しています。発表前に実機でお試しください。

ファイルは端末内で処理されます。公開サイトの読み込みが完了すると、アプリ、ガイド、サンプルがオフライン用に保存されます。同じブラウザーの同じプロファイルに保存できる下書きは一つです。**定期的に .kys をダウンロードしてください。** サイトデータの消去で下書きが失われることがあります。プレーヤーでの閲覧中は、編集への切り替えを承認するまで下書きは変わりません。

リンクにはプロジェクトは含まれません。プロジェクトにはカメラ枠の外の原画も含まれます。選んだ範囲だけを見せたいときは動画を共有してください。

## ガイドと開発

[はじめにとショートカット](docs/guide.ja.md) · [再生と動画](docs/playback.ja.md) · [リーダーとの連携](docs/reader.ja.md) · [プロジェクト形式と制限](docs/format.ja.md)

Node.js 24 以降で `npm ci`、`npm run dev` の順に実行します。テストは `npm test` と `npm run e2e`、本番用のビルドと確認には `npm run build` と `npm run preview` を使います。`npm run sample` で `docs/images/editor.webp` を更新し、各話の `.kys` を `examples/` に作成できます。構成と公開方法は[開発ガイド](README.md#develop-locally)をご覧ください。
