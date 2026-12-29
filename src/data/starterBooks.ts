import type { BookMeta } from "../domain/book.ts";
import { STARTER_COMIC } from "./starterComic.ts";

/**
 * Built-in starter library shown on a first visit so the shelf interaction is
 * visible immediately. Covers are original SVG artwork and the four-page
 * excerpts are original editorial copy (not full copyrighted book texts).
 */
export const STARTER_BOOKS: BookMeta[] = [
  {
    "id": "starter-01",
    "title": "百年孤独",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%231c4a3f%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%231c4a3f%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%231c4a3f%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23f4ead2%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2286%22%20fill%3D%22none%22%20stroke%3D%22%23d5b56f%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2258%22%20fill%3D%22none%22%20stroke%3D%22%23d5b56f%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2216%22%20fill%3D%22%23d5b56f%22%2F%3E%3Ccircle%20cx%3D%22334%22%20cy%3D%22280%22%20r%3D%2210%22%20fill%3D%22%23d5b56f%22%2F%3E%3Ccircle%20cx%3D%2235%22%20cy%3D%22310%22%20r%3D%227%22%20fill%3D%22%23d5b56f%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23f4ead2%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E7%99%BE%E5%B9%B4%E5%AD%A4%E7%8B%AC%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23f4ead2%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23d5b56f%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "百年孤独 · 栖页试读",
        "text": "这是《百年孤独》的示例试读页。\n\n布恩迪亚家族七代人的传奇，在魔幻与真实之间，写尽时间、记忆与孤独。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "加西亚·马尔克斯把一个小镇马孔多的兴衰，铺陈成一部家族史诗。书中反复出现的名字、预言与循环，让时间像一条首尾相接的河流。\n\n读它的时候，不妨放慢一点：那些看似离奇的情节，往往正是现实最凝练的倒影。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "午后的光从窗棂斜进来，落在旧桌面的木纹上。一个人讲故事，另一个人听；故事讲到第三代人的时候，听的人已经分不清哪些是记忆，哪些是预言。\n\n孤独并不喧哗，它只是让每一代人都在同一个地方，重新学会如何开口。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《百年孤独》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0.38,
    "bookmarks": [
      0
    ],
    "sourceFile": "百年孤独.epub"
  },
  {
    "id": "starter-02",
    "title": "瓦尔登湖",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%232f513c%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%232f513c%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%232f513c%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23eef1df%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M30%20480%20L130%20300%20L190%20380%20L260%20240%20L370%20480%20Z%22%20fill%3D%22%23b6c98f%22%20opacity%3D%22.9%22%2F%3E%3Cpath%20d%3D%22M110%20480%20L210%20330%20L300%20480%20Z%22%20fill%3D%22%232f513c%22%20opacity%3D%22.55%22%2F%3E%3Ccircle%20cx%3D%22310%22%20cy%3D%22245%22%20r%3D%2224%22%20fill%3D%22%23eef1df%22%20opacity%3D%22.85%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23eef1df%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E7%93%A6%E5%B0%94%E7%99%BB%E6%B9%96%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23eef1df%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23b6c98f%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "瓦尔登湖 · 栖页试读",
        "text": "这是《瓦尔登湖》的示例试读页。\n\n在湖边独居两年，重新丈量生活真正需要多少东西。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "梭罗在瓦尔登湖畔亲手建起一间小屋，独自生活、观察四季、记录开销，也记录内心。他并非逃离社会，而是想通过一次简朴的试验，弄清生活最基本的需要是什么。\n\n书中大段关于湖面、树林与晨雾的描写，节奏缓慢而清澈。它提醒我们：拥有得更少，有时反而看得更清楚。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "清晨的湖面像一张尚未落笔的纸。雾气贴着水面移动，岸边的松枝滴下昨夜的雨。\n\n我走到屋外，把一捧湖水泼在脸上。世界在这一刻没有别的要求：砍柴、煮饭、读几页书，然后在天黑之前，认真看一次日落。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《瓦尔登湖》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "瓦尔登湖.epub"
  },
  {
    "id": "starter-03",
    "title": "局外人",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23e8e2d4%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23e8e2d4%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23e8e2d4%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23233349%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cg%20fill%3D%22none%22%20stroke%3D%22%233c6b8f%22%20stroke-width%3D%223%22%3E%3Cpath%20d%3D%22M40%20470%20Q%20120%20430%20200%20470%20T%20360%20470%22%2F%3E%3Cpath%20d%3D%22M40%20454%20Q%20120%20414%20200%20454%20T%20360%20454%22%2F%3E%3Cpath%20d%3D%22M40%20438%20Q%20120%20398%20200%20438%20T%20360%20438%22%2F%3E%3Cpath%20d%3D%22M40%20422%20Q%20120%20382%20200%20422%20T%20360%20422%22%2F%3E%3Cpath%20d%3D%22M40%20406%20Q%20120%20366%20200%20406%20T%20360%20406%22%2F%3E%3Cpath%20d%3D%22M40%20390%20Q%20120%20350%20200%20390%20T%20360%20390%22%2F%3E%3Cpath%20d%3D%22M40%20374%20Q%20120%20334%20200%20374%20T%20360%20374%22%2F%3E%3C%2Fg%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23233349%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E5%B1%80%E5%A4%96%E4%BA%BA%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23233349%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%233c6b8f%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "局外人 · 栖页试读",
        "text": "这是《局外人》的示例试读页。\n\n一个对世界缺乏表演欲的人，如何面对日常的荒诞与审判。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "加缪笔下的默尔索，母亲去世时没有哭，在葬礼上记不清细节，后来又在海滩上开枪打死一个人。审判他的，似乎不只是法律，还有所有人对“正常人应该如何表现”的期待。\n\n小说冷静、简短，却把人与世界之间那层无法消除的隔膜写得令人难忘。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "海水很亮，阳光压在眼皮上，一切都显得过分直接。他只想找一个阴凉的地方，把那股嗡嗡作响的燥热赶走。\n\n后来人们问他为什么，他答不上来。许多事情的发生，好像并没有一个体面的理由；而他只是不愿意替自己编造一个。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《局外人》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "txt",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "局外人.txt"
  },
  {
    "id": "starter-04",
    "title": "献给阿尔吉侬的花束",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%2349356d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2349356d%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%2349356d%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23f3e9f7%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2286%22%20fill%3D%22none%22%20stroke%3D%22%23d3b5ec%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2258%22%20fill%3D%22none%22%20stroke%3D%22%23d3b5ec%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2216%22%20fill%3D%22%23d3b5ec%22%2F%3E%3Ccircle%20cx%3D%22334%22%20cy%3D%22280%22%20r%3D%2210%22%20fill%3D%22%23d3b5ec%22%2F%3E%3Ccircle%20cx%3D%2235%22%20cy%3D%22310%22%20r%3D%227%22%20fill%3D%22%23d3b5ec%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22106%22%20fill%3D%22%23f3e9f7%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2239%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E7%8C%AE%E7%BB%99%E9%98%BF%E5%B0%94%E5%90%89%3C%2Ftspan%3E%3Ctspan%20x%3D%2248%22%20dy%3D%2250%22%3E%E4%BE%AC%E7%9A%84%E8%8A%B1%E6%9D%9F%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23f3e9f7%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23d3b5ec%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "献给阿尔吉侬的花束 · 栖页试读",
        "text": "这是《献给阿尔吉侬的花束》的示例试读页。\n\n一场让人变聪明的实验，也让人重新理解尊严与爱的重量。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "查理·高登原本是一名智商只有六十多的面包店工人，渴望变聪明，于是接受了脑部手术。他的智力迅速提升，甚至超越了身边的人，却也逐渐看清了昔日的善意与嘲弄。\n\n故事以查理的“进步报告”写成，错别字的变化、语句的成熟与退化，本身就是叙事的一部分。读到最后，很难不为那只叫阿尔吉侬的小白鼠动容。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "查理坐在实验室里，看着笼子里的阿尔吉侬穿过迷宫。它跑得那样快，像已经记住了所有转弯的地方。\n\n他忽然想：如果聪明会让一个人变得孤单，那笨一点的时候，为什么反而有人愿意坐在他身边笑？他把这个念头写进报告，又小心地收好笔。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《献给阿尔吉侬的花束》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "献给阿尔吉侬的花束.epub"
  },
  {
    "id": "starter-05",
    "title": "看不见的城市",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23344b63%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23344b63%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23344b63%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23f1eadc%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cg%20fill%3D%22none%22%20stroke%3D%22%23d7b97d%22%20stroke-width%3D%222%22%20opacity%3D%22.85%22%3E%3Crect%20x%3D%2255%22%20y%3D%22225%22%20width%3D%22290%22%20height%3D%22250%22%2F%3E%3Crect%20x%3D%2269%22%20y%3D%22237%22%20width%3D%22262%22%20height%3D%22230%22%2F%3E%3Crect%20x%3D%2283%22%20y%3D%22249%22%20width%3D%22234%22%20height%3D%22210%22%2F%3E%3Crect%20x%3D%2297%22%20y%3D%22261%22%20width%3D%22206%22%20height%3D%22190%22%2F%3E%3Crect%20x%3D%22111%22%20y%3D%22273%22%20width%3D%22178%22%20height%3D%22170%22%2F%3E%3Crect%20x%3D%22125%22%20y%3D%22285%22%20width%3D%22150%22%20height%3D%22150%22%2F%3E%3C%2Fg%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23f1eadc%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E7%9C%8B%E4%B8%8D%E8%A7%81%E7%9A%84%E5%9F%8E%E5%B8%82%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23f1eadc%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23d7b97d%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "看不见的城市 · 栖页试读",
        "text": "这是《看不见的城市》的示例试读页。\n\n马可·波罗向忽必烈讲述城市，每一座城都是欲望与记忆的倒影。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "卡尔维诺让马可·波罗向年迈的忽必烈描述一座又一座城市：有的由桥与街道构成，有的由记忆、贸易、镜子或名字构成。\n\n这些城市也许从未存在于地图上，却真实地存在于讲述与想象之间。你读到的每一座城，最后都可能变成你曾经住过或想去的地方。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "城市在黄昏时分成两半：一半是石头的街道，一半是行人心里的故乡。\n\n马可·波罗说，旅行者真正带回来的，并不是某一条路的名字，而是他在路上看世界的方式。忽必烈沉默了很久，仿佛从窗外的晚霞里，认出了自己从未到过的一座城。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《看不见的城市》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [
      0
    ],
    "sourceFile": "看不见的城市.epub"
  },
  {
    "id": "starter-06",
    "title": "红楼梦",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%237d2529%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%237d2529%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%237d2529%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23f7e7d2%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M60%20470%20C%20130%20300%2C%20190%20380%2C%20230%20255%20S%20330%20250%2C%20350%20170%22%20fill%3D%22none%22%20stroke%3D%22%23dbb27b%22%20stroke-width%3D%2212%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M96%20480%20C%20160%20344%2C%20240%20400%2C%20310%20300%22%20fill%3D%22none%22%20stroke%3D%22%23dbb27b%22%20stroke-width%3D%223%22%20opacity%3D%22.7%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23f7e7d2%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E7%BA%A2%E6%A5%BC%E6%A2%A6%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23f7e7d2%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23dbb27b%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "红楼梦 · 栖页试读",
        "text": "这是《红楼梦》的示例试读页。\n\n大观园的繁华与散场，一群年轻人的命运与一个家族的黄昏。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "曹雪芹以细腻的笔触，写贾府由盛而衰的过程，也写大观园里一群年轻生命的欢喜、才情与无可挽回的离散。\n\n书中人物众多，却各有声口；诗词、饮食、园林与日常礼数，织成一幅细密的生活长卷。越是读得慢，越能听见繁华背后那声轻轻的叹息。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "园中花开得正好，姐妹们分题作诗，笑声穿过回廊，落在水面上。那一刻，谁也没有去想宴席终会散场，花事终会阑珊。\n\n可风一过，花瓣还是落了。有人把落花扫进土里，有人站在树下出神。世事大抵如此：最盛的时候，离结束已经不远了。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《红楼梦》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "txt",
    "progress": 0.2,
    "bookmarks": [],
    "sourceFile": "红楼梦.txt"
  },
  {
    "id": "starter-07",
    "title": "三体",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%2313171c%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2313171c%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%2313171c%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23e8eef1%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2286%22%20fill%3D%22none%22%20stroke%3D%22%23d24d3e%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2258%22%20fill%3D%22none%22%20stroke%3D%22%23d24d3e%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22270%22%20cy%3D%22340%22%20r%3D%2216%22%20fill%3D%22%23d24d3e%22%2F%3E%3Ccircle%20cx%3D%22334%22%20cy%3D%22280%22%20r%3D%2210%22%20fill%3D%22%23d24d3e%22%2F%3E%3Ccircle%20cx%3D%2235%22%20cy%3D%22310%22%20r%3D%227%22%20fill%3D%22%23d24d3e%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23e8eef1%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E4%B8%89%E4%BD%93%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23e8eef1%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23d24d3e%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "三体 · 栖页试读",
        "text": "这是《三体》的示例试读页。\n\n当人类第一次回应宇宙深处的信号，文明的尺度被彻底改写。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "刘慈欣从文革年代的一段往事写起，让一位天文学家在绝望中向宇宙发出信号。多年以后，三体文明收到并回复：不要回答。\n\n小说把硬核的物理想象、文明博弈与人类处境的追问交织在一起。读完以后，再抬头看星空，感觉会不太一样。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "夜空很干净，星星像撒在黑色绒布上的盐。叶文洁把接收设备调到那个频率，屏幕上的波形一明一灭，像有人在很远的地方敲门。\n\n她知道，只要按下那个键，人类就不再是宇宙中唯一讲故事的人了。窗外风声很大，她听见自己的心跳，比任何时候都清楚。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《三体》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "三体.epub"
  },
  {
    "id": "starter-08",
    "title": "平凡的世界",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23b58641%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23b58641%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23b58641%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%232c1d12%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M30%20480%20L130%20300%20L190%20380%20L260%20240%20L370%20480%20Z%22%20fill%3D%22%23f1d9ad%22%20opacity%3D%22.9%22%2F%3E%3Cpath%20d%3D%22M110%20480%20L210%20330%20L300%20480%20Z%22%20fill%3D%22%23b58641%22%20opacity%3D%22.55%22%2F%3E%3Ccircle%20cx%3D%22310%22%20cy%3D%22245%22%20r%3D%2224%22%20fill%3D%22%232c1d12%22%20opacity%3D%22.85%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%232c1d12%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E5%B9%B3%E5%87%A1%E7%9A%84%E4%B8%96%E7%95%8C%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%232c1d12%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23f1d9ad%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "平凡的世界 · 栖页试读",
        "text": "这是《平凡的世界》的示例试读页。\n\n在黄土地上，普通青年怎样用劳动与选择走向自己的世界。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "路遥把目光投向黄土高原上的双水村，写孙少安、孙少平兄弟在贫困与时代变化中各自寻找出路的经历。\n\n小说篇幅辽阔，人物朴素而坚韧。它不回避生活的沉重，也不吝惜那些微弱却真实的亮光：一顿饱饭、一本书、一次被理解的时刻。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "天还没亮，山梁上浮着一层薄薄的青灰色。少平把书揣进怀里，扛起工具往工地走，脚下的土路被露水打湿。\n\n他知道自己也许一辈子都成不了什么大人物，但只要还能劳动、还能读书、还能在夜里想一想远方，这平凡的日子就有了继续走下去的力气。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《平凡的世界》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "txt",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "平凡的世界.txt"
  },
  {
    "id": "starter-09",
    "title": "月亮与六便士",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%231f3559%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%231f3559%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%231f3559%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23f5eddc%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M90%20480%20V270%20A110%20110%200%200%201%20310%20270%20V480%20Z%22%20fill%3D%22none%22%20stroke%3D%22%23d6b985%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M130%20480%20V280%20A70%2070%200%200%201%20270%20280%20V480%22%20fill%3D%22none%22%20stroke%3D%22%23d6b985%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22268%22%20r%3D%2232%22%20fill%3D%22%23d6b985%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23f5eddc%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E6%9C%88%E4%BA%AE%E4%B8%8E%E5%85%AD%E4%BE%BF%E5%A3%AB%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23f5eddc%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23d6b985%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "月亮与六便士 · 栖页试读",
        "text": "这是《月亮与六便士》的示例试读页。\n\n一个人到中年忽然抛下安稳生活，去追逐画画这件事本身。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "毛姆借一个离经叛道的主人公，追问艺术、体面与自由之间的距离。月亮悬在头顶，六便士躺在脚边，大多数人一生都在两者之间张望。\n\n这不是一本鼓励人贸然出走的小说，而是一面镜子：你真正不愿放弃的东西是什么？"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "夜里收好最后一只杯子，他忽然觉得房间小得放不下一个梦。窗外的月亮很亮，像一枚没有人认领的硬币。\n\n第二天，他照常出门，只是在路口多站了一会儿。人来人往，没有人知道那一刻他心里已经离开过很多次。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《月亮与六便士》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "月亮与六便士.epub"
  },
  {
    "id": "starter-10",
    "title": "小王子",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23efe2bd%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23efe2bd%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23efe2bd%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%233e3223%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22200%22%20cy%3D%22330%22%20r%3D%22108%22%20fill%3D%22%23c27a3a%22%20opacity%3D%22.92%22%2F%3E%3Cg%20stroke%3D%22%23efe2bd%22%20stroke-width%3D%223%22%3E%3Cline%20x1%3D%2275%22%20y1%3D%22190%22%20x2%3D%2275%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22106%22%20y1%3D%22190%22%20x2%3D%22106%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22137%22%20y1%3D%22190%22%20x2%3D%22137%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22168%22%20y1%3D%22190%22%20x2%3D%22168%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22199%22%20y1%3D%22190%22%20x2%3D%22199%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22230%22%20y1%3D%22190%22%20x2%3D%22230%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22261%22%20y1%3D%22190%22%20x2%3D%22261%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22292%22%20y1%3D%22190%22%20x2%3D%22292%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22323%22%20y1%3D%22190%22%20x2%3D%22323%22%20y2%3D%22482%22%2F%3E%3C%2Fg%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%233e3223%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E5%B0%8F%E7%8E%8B%E5%AD%90%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%233e3223%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23c27a3a%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "小王子 · 栖页试读",
        "text": "这是《小王子》的示例试读页。\n\n来自小行星的旅行者，用最天真的问题，照见成年人遗忘的东西。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "圣埃克苏佩里写给大人的童话。小王子离开自己的星球，拜访一个又一个奇怪的邻居，最后在地球上遇见狐狸与飞行员。\n\n那些关于驯养、责任与离别的句子，小时候读来轻盈，长大后再读，却句句都有回声。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "狐狸说，真正重要的东西，要用心才能看见。小王子把这句话记了很久，久到星光落满肩头。\n\n他想起自己星球上那朵玫瑰。她也许并不独一无二，但因为被浇过水、挡过风、耐心地听过抱怨，她才成了世上唯一的玫瑰。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《小王子》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0.12,
    "bookmarks": [],
    "sourceFile": "小王子.epub"
  },
  {
    "id": "starter-11",
    "title": "人类简史",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23b4532f%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23b4532f%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23b4532f%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23faecd8%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cg%20fill%3D%22none%22%20stroke%3D%22%23f0cda3%22%20stroke-width%3D%223%22%3E%3Cpath%20d%3D%22M40%20470%20Q%20120%20430%20200%20470%20T%20360%20470%22%2F%3E%3Cpath%20d%3D%22M40%20454%20Q%20120%20414%20200%20454%20T%20360%20454%22%2F%3E%3Cpath%20d%3D%22M40%20438%20Q%20120%20398%20200%20438%20T%20360%20438%22%2F%3E%3Cpath%20d%3D%22M40%20422%20Q%20120%20382%20200%20422%20T%20360%20422%22%2F%3E%3Cpath%20d%3D%22M40%20406%20Q%20120%20366%20200%20406%20T%20360%20406%22%2F%3E%3Cpath%20d%3D%22M40%20390%20Q%20120%20350%20200%20390%20T%20360%20390%22%2F%3E%3Cpath%20d%3D%22M40%20374%20Q%20120%20334%20200%20374%20T%20360%20374%22%2F%3E%3C%2Fg%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23faecd8%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E4%BA%BA%E7%B1%BB%E7%AE%80%E5%8F%B2%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23faecd8%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23f0cda3%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "人类简史 · 栖页试读",
        "text": "这是《人类简史》的示例试读页。\n\n从认知革命到现代世界，一次跨越数万年的大历史叙述。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "赫拉利把人类的历史压缩进一条清晰而有争议的线索：我们如何从一种普通的灵长类动物，变成能够共同相信故事、从而大规模协作的物种。\n\n读这本书最好的方式，是带着问题去读。不必同意每一个判断，但它会让你重新打量那些习以为常的制度与观念。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "智人并不是最强壮的，却学会了在火堆旁交换消息，也开始讲述那些并不存在于眼前的东西。\n\n于是，部落之外的陌生人可以为了同一个图腾、同一条律法或同一种货币走到一起。故事有了重量，历史也就此改变了方向。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《人类简史》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "txt",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "人类简史.txt"
  },
  {
    "id": "starter-12",
    "title": "设计中的设计",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23f1ece0%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23f1ece0%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23f1ece0%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23272522%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cg%20fill%3D%22none%22%20stroke%3D%22%23c14636%22%20stroke-width%3D%222%22%20opacity%3D%22.85%22%3E%3Crect%20x%3D%2255%22%20y%3D%22225%22%20width%3D%22290%22%20height%3D%22250%22%2F%3E%3Crect%20x%3D%2269%22%20y%3D%22237%22%20width%3D%22262%22%20height%3D%22230%22%2F%3E%3Crect%20x%3D%2283%22%20y%3D%22249%22%20width%3D%22234%22%20height%3D%22210%22%2F%3E%3Crect%20x%3D%2297%22%20y%3D%22261%22%20width%3D%22206%22%20height%3D%22190%22%2F%3E%3Crect%20x%3D%22111%22%20y%3D%22273%22%20width%3D%22178%22%20height%3D%22170%22%2F%3E%3Crect%20x%3D%22125%22%20y%3D%22285%22%20width%3D%22150%22%20height%3D%22150%22%2F%3E%3C%2Fg%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23272522%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E8%AE%BE%E8%AE%A1%E4%B8%AD%E7%9A%84%E8%AE%BE%E8%AE%A1%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23272522%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23c14636%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "设计中的设计 · 栖页试读",
        "text": "这是《设计中的设计》的示例试读页。\n\n设计不是把东西做得更花哨，而是重新发现日常里被忽略的问题。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "原研哉从“无印良品”的实践出发，讨论设计如何回到生活本身。空、留白、触感与节制，并不是风格的装饰，而是邀请使用者共同完成作品的方式。\n\n这本书适合随手翻到任意一页：它不急着给出答案，而是让你重新看见一只杯子、一张纸、一盏灯里的分寸。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "把一张白纸放在桌上，它什么也没有说。可当一只手伸过来，准备在上面写字时，空白忽然有了重量。\n\n设计有时就是替这种重量找一个恰当的位置：不喧哗，不多余，让使用它的人自然地开始生活。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《设计中的设计》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [
      0
    ],
    "sourceFile": "设计中的设计.epub"
  },
  {
    "id": "starter-13",
    "title": "深度工作",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%2317383b%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2317383b%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%2317383b%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23e9f2e8%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cg%20fill%3D%22%238db5a8%22%3E%3Ccircle%20cx%3D%2294%22%20cy%3D%22238%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22238%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22238%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22253%22%20cy%3D%22238%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22306%22%20cy%3D%22238%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%2294%22%20cy%3D%22271%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22271%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22271%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22253%22%20cy%3D%22271%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22306%22%20cy%3D%22271%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%2294%22%20cy%3D%22304%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22304%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22304%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22253%22%20cy%3D%22304%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22306%22%20cy%3D%22304%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%2294%22%20cy%3D%22337%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22337%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22337%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22253%22%20cy%3D%22337%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22306%22%20cy%3D%22337%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%2294%22%20cy%3D%22370%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22370%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22370%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22253%22%20cy%3D%22370%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22306%22%20cy%3D%22370%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%2294%22%20cy%3D%22403%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22403%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22403%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22253%22%20cy%3D%22403%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22306%22%20cy%3D%22403%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%2294%22%20cy%3D%22436%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22436%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22436%22%20r%3D%2211%22%2F%3E%3Ccircle%20cx%3D%22253%22%20cy%3D%22436%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22306%22%20cy%3D%22436%22%20r%3D%228%22%2F%3E%3C%2Fg%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23e9f2e8%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E6%B7%B1%E5%BA%A6%E5%B7%A5%E4%BD%9C%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23e9f2e8%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%238db5a8%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "深度工作 · 栖页试读",
        "text": "这是《深度工作》的示例试读页。\n\n在分心的时代，重新训练专注，把时间交给真正重要的事。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "卡尔·纽波特把“深度工作”定义为在无干扰状态下进行的高认知活动。它能把你的技能推向极限，也能创造出难以复制的价值。\n\n书中既有神经科学与心理学的解释，也有可以马上实践的时间安排与仪式。重要的不是把自己逼得更紧，而是为专注留出一块不被打断的地方。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "清晨的第一小时，房间里只有键盘与呼吸的声音。窗外的消息提示还没有醒来，世界暂时没有要求你立刻回应什么。\n\n专注并不是一种天赋，它更像一间需要每天打扫的房间。今天把手机放远一点，把最重要的一件事放在桌面上，就已经开始了。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《深度工作》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0.64,
    "bookmarks": [],
    "sourceFile": "深度工作.epub"
  },
  {
    "id": "starter-14",
    "title": "思考，快与慢",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23d9a735%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23d9a735%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23d9a735%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%232c2114%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M60%20470%20C%20130%20300%2C%20190%20380%2C%20230%20255%20S%20330%20250%2C%20350%20170%22%20fill%3D%22none%22%20stroke%3D%22%23f7e7bf%22%20stroke-width%3D%2212%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M96%20480%20C%20160%20344%2C%20240%20400%2C%20310%20300%22%20fill%3D%22none%22%20stroke%3D%22%23f7e7bf%22%20stroke-width%3D%223%22%20opacity%3D%22.7%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%232c2114%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E6%80%9D%E8%80%83%EF%BC%8C%E5%BF%AB%E4%B8%8E%E6%85%A2%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%232c2114%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23f7e7bf%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "思考，快与慢 · 栖页试读",
        "text": "这是《思考，快与慢》的示例试读页。\n\n直觉与理性如何共同做决定，以及我们为何常常被自己的大脑误导。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "卡尼曼用“系统一”和“系统二”来描述我们思考的两套机制：一套快速、自动、充满直觉；另一套缓慢、费力、负责审慎计算。\n\n大量生动的实验说明，人并不像自己以为的那样理性。了解这些偏差，并不能让我们永不犯错，却能让我们在重要判断前多停一秒。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "看到一个数字，你的脑海里已经先有了一个大概的答案；过了一会儿，你才想起去检查它是否合理。\n\n那第一反应并不总是错的，它常常帮我们省下力气。但在真正重要的选择面前，愿意慢下来的人，才有机会看见自己最初的偏见。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《思考，快与慢》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "思考，快与慢.epub"
  },
  {
    "id": "starter-15",
    "title": "围城",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%236c2330%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%236c2330%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%236c2330%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23f6e8d7%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M90%20480%20V270%20A110%20110%200%200%201%20310%20270%20V480%20Z%22%20fill%3D%22none%22%20stroke%3D%22%23d6ac7b%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M130%20480%20V280%20A70%2070%200%200%201%20270%20280%20V480%22%20fill%3D%22none%22%20stroke%3D%22%23d6ac7b%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22268%22%20r%3D%2232%22%20fill%3D%22%23d6ac7b%22%2F%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23f6e8d7%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E5%9B%B4%E5%9F%8E%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23f6e8d7%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23d6ac7b%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "围城 · 栖页试读",
        "text": "这是《围城》的示例试读页。\n\n婚姻、职业与人情世故，像一座想进去又想出来的城。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "钱锺书以机智、辛辣又带着温情的笔调，写一群知识分子在抗战时期的生活与周旋。方鸿渐从留学归来到恋爱、求职、成家，一路跌跌撞撞。\n\n“城外的人想冲进去，城里的人想逃出来。”这句比喻早已超出婚姻，成为人们对各种处境的自嘲。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "饭桌上的人各自说着体面话，筷子起落之间，谁也没有把真正的意思说完。方鸿渐忽然觉得，生活像一件剪裁得不合身的长衫，怎么整理都差着一点。\n\n可日子仍要往下过。明天还有新的信要写，新的客要见，新的城要进，或者要出。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《围城》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "epub",
    "progress": 0,
    "bookmarks": [],
    "sourceFile": "围城.epub"
  },
  {
    "id": "starter-16",
    "title": "活着",
    "cover": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22560%22%20viewBox%3D%220%200%20400%20560%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23242221%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23242221%22%20stop-opacity%3D%22.82%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%20%20%3Crect%20width%3D%22400%22%20height%3D%22560%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2214%22%20height%3D%22560%22%20fill%3D%22%23242221%22%20style%3D%22filter%3Abrightness(.72)%22%2F%3E%0A%20%20%3Crect%20x%3D%2214%22%20y%3D%220%22%20width%3D%223%22%20height%3D%22560%22%20fill%3D%22%23000%22%20opacity%3D%22.25%22%2F%3E%0A%20%20%3Crect%20x%3D%2242%22%20y%3D%2242%22%20width%3D%22316%22%20height%3D%22476%22%20fill%3D%22none%22%20stroke%3D%22%23f2e6d2%22%20stroke-opacity%3D%22.28%22%20stroke-width%3D%221%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%22200%22%20cy%3D%22330%22%20r%3D%22108%22%20fill%3D%22%23c94d36%22%20opacity%3D%22.92%22%2F%3E%3Cg%20stroke%3D%22%23242221%22%20stroke-width%3D%223%22%3E%3Cline%20x1%3D%2275%22%20y1%3D%22190%22%20x2%3D%2275%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22106%22%20y1%3D%22190%22%20x2%3D%22106%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22137%22%20y1%3D%22190%22%20x2%3D%22137%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22168%22%20y1%3D%22190%22%20x2%3D%22168%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22199%22%20y1%3D%22190%22%20x2%3D%22199%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22230%22%20y1%3D%22190%22%20x2%3D%22230%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22261%22%20y1%3D%22190%22%20x2%3D%22261%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22292%22%20y1%3D%22190%22%20x2%3D%22292%22%20y2%3D%22482%22%2F%3E%3Cline%20x1%3D%22323%22%20y1%3D%22190%22%20x2%3D%22323%22%20y2%3D%22482%22%2F%3E%3C%2Fg%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22120%22%20fill%3D%22%23f2e6d2%22%20font-family%3D%22'Songti%20SC'%2C'STSong'%2C'Noto%20Serif%20CJK%20SC'%2CGeorgia%2Cserif%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%20letter-spacing%3D%222%22%3E%3Ctspan%20x%3D%2248%22%20dy%3D%220%22%3E%E6%B4%BB%E7%9D%80%3C%2Ftspan%3E%3C%2Ftext%3E%0A%20%20%3Ctext%20x%3D%2248%22%20y%3D%22514%22%20fill%3D%22%23f2e6d2%22%20font-family%3D%22'Avenir%20Next'%2C'PingFang%20SC'%2Csans-serif%22%20font-size%3D%2212%22%20letter-spacing%3D%223%22%20opacity%3D%22.78%22%3E%E6%A0%96%E9%A1%B5%E8%97%8F%E4%B9%A6%20%C2%B7%20QIYUE%20EDITION%3C%2Ftext%3E%0A%20%20%3Crect%20x%3D%22336%22%20y%3D%22494%22%20width%3D%2218%22%20height%3D%2218%22%20fill%3D%22%23c94d36%22%2F%3E%0A%3C%2Fsvg%3E",
    "pages": [
      {
        "kind": "text",
        "title": "活着 · 栖页试读",
        "text": "这是《活着》的示例试读页。\n\n在时代与命运的反复冲刷里，一个普通人如何守住活着本身。\n\n你可以在书架上点击「打开」预览内页，再点「阅读」开始翻阅。"
      },
      {
        "kind": "text",
        "title": "内容导读",
        "text": "余华用克制而缓慢的叙述，讲福贵的一生：年轻时的荒唐，战乱中的侥幸，以及一次次告别亲人的疼痛。\n\n小说没有给苦难镀上光环，也不刻意控诉。它只是让一个人坐在田埂上，把经历过的日子慢慢讲完。读完以后，“活着”这两个字会变得很重。"
      },
      {
        "kind": "text",
        "title": "试读片段",
        "text": "老人赶着老牛从田埂上走过，夕阳把人和牛的影子拉得很长。他一边走，一边回头同老牛说话，像同一位相识多年的老友。\n\n风吹过稻田，四处都是安静的声音。日子坏的时候要过，好的时候也要过；人是为了活着本身而活着，不是为别的什么。"
      },
      {
        "kind": "text",
        "title": "写在最后",
        "text": "《活着》被收进“栖页”的示例书架，希望它成为你私人书房的第一束光。\n\n这份示例包含我们为它设计的书脊与封面、四页导读与试读文字，以及完整的书架交互。以上文字为栖页原创导读，并非原书正文。\n\n你可以继续导入自己的 EPUB、PDF、TXT、FB2 或 CBZ 文件，替换或丰富这座书架。"
      }
    ],
    "toc": [
      {
        "label": "栖页试读",
        "pageIndex": 0
      },
      {
        "label": "内容导读",
        "pageIndex": 1
      },
      {
        "label": "试读片段",
        "pageIndex": 2
      },
      {
        "label": "写在最后",
        "pageIndex": 3
      }
    ],
    "format": "txt",
    "progress": 0,
    "bookmarks": [
      0
    ],
    "sourceFile": "活着.txt"
  },
  STARTER_COMIC,
];

function copyStarterBook(book: BookMeta): BookMeta {
  return {
    ...book,
    pages: book.pages.map((page) => ({ ...page })),
    toc: book.toc.map((entry) => entry.location
      ? { ...entry, location: { ...entry.location } }
      : { ...entry }),
    bookmarks: [...book.bookmarks],
    ...(book.lastLocation && { lastLocation: { ...book.lastLocation } }),
    ...(book.annotations && { annotations: book.annotations.map((entry) => ({ ...entry, location: { ...entry.location } })) }),
    ...(book.readingSettings && { readingSettings: { ...book.readingSettings } }),
  };
}

/** Return independent copies so reader progress never mutates the starter data. */
export function createStarterLibrary(): BookMeta[] {
  return STARTER_BOOKS.map(copyStarterBook);
}

/** Add only the newly introduced comic when migrating an existing sample shelf. */
export function createStarterComic(): BookMeta {
  return copyStarterBook(STARTER_COMIC);
}
