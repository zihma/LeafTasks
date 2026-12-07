# 一叶清单

设置日期后，未完成的任务显示距离该日期结束还剩多久；过了本地午夜显示「已逾期」。

一款中文离线 Android 待办应用。可以把任务分到不同清单，设置截止日期、添加备注和星标，也可以将任务拆成可勾选的子任务。数据保存在设备上。

[下载 Android 安装包（v1.3）](https://github.com/zihma/LeafTasks/releases/tag/v1.3) · 支持 Android 8.0 及以上版本。

<img src="docs/preview.png" alt="绿色主题的任务清单首页" width="320">

## 本地开发

用 Android Studio 打开项目根目录，安装 Android SDK Platform 35 后运行应用。安卓入口位于 `src/main/java`，离线界面位于 `src/main/assets`。


## 交互动效

清单标签翻转、星标粒子和子任务勾选改编自观默的 [UI Moments 原创控件](https://github.com/guanmo-ai/ui-moments/tree/a82d4693aa965034e676f0abf3bd4fcbdac8243c/gallery/originals)，采用 [MIT 许可](src/main/assets/UI-Moments-LICENSE.txt)。保存新任务时卡片展开并亮起，完成任务时先勾选划线，再收起卡片。清空待办时会飘出绿叶。系统偏好减少动态效果时，界面直接切换状态。

