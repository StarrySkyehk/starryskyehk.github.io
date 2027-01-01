import type { ProfileConfig } from "../types/config";

// 个人资料配置
export const profileConfig: ProfileConfig = {
	avatar: "assets/images/avatar.png", // 相对于 /src 目录。如果以 '/' 开头，则相对于 /public 目录
	name: "StarrySkyehk",
	bio: "在代码与星空之间，打造顺手、零冗余、本地优先的小工具",
	typewriter: {
		enable: true, // 启用个人简介打字机效果
		speed: 80, // 打字速度（毫秒）
	},
	links: [
		{
			name: "GitHub",
			icon: "fa7-brands:github",
			url: "https://github.com/StarrySkyehk",
		},
		// 如需添加更多社交链接，取消下面注释并填写你的账号地址
		// {
		// 	name: "Bilibili",
		// 	icon: "fa7-brands:bilibili",
		// 	url: "https://space.bilibili.com/你的UID",
		// },
		// {
		// 	name: "X",
		// 	icon: "fa7-brands:x-twitter",
		// 	url: "https://x.com/your_handle",
		// },
		// {
		// 	name: "Telegram",
		// 	icon: "fa7-brands:telegram",
		// 	url: "https://t.me/your_handle",
		// },
	],
};
