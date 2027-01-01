import type { PioConfig } from "../types/config";

// Pio 看板娘配置
export const pioConfig: PioConfig = {
	enable: true, // 启用看板娘
	models: ["/pio/models/NOIR/noir.model3.json"], // 默认模型路径
	position: "left", // 模型位置
	width: 280, // 默认宽度
	height: 250, // 默认高度
	mode: "draggable", // 默认为可拖拽模式
	hiddenOnMobile: true, // 默认在移动设备上隐藏
	hideAboutMenu: false, // 隐藏内置 About 菜单按钮
	dialog: {
		welcome: "欢迎来到 StarrySkyehk 的小站~", // 欢迎词
		touch: [
			"干嘛突然戳我呀？",
			"轻轻一点就好啦~",
			"要来看看项目作品吗？",
			"今天也一起愉快摸鱼吧！",
		], // 触摸提示
		home: "点击这里可以回到首页哦~", // 首页提示
		skin: ["想看看我的新装扮吗？", "这套看起来还不错吧~"], // 换装提示
		close: "QWQ 下次再见啦~", // 关闭提示
		link: "https://github.com/StarrySkyehk", // 关于链接
	},
};
