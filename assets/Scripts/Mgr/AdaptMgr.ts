import { _decorator, Component, Node, ResolutionPolicy, view } from "cc";
const { ccclass, property } = _decorator;
/**
 * @desc 屏幕适配管理器
 * 需要自己写一个具体的UI适配方案，继承这个类来调用这个方法
 * 例如:
 * 	import { _decorator, Component, Node, view } from "cc";
 * 	import { AdaptMgr } from "../FrameWork_3x/mgrs/AdaptMgr";
 * 	const { ccclass, property } = _decorator;
 *
 * 	@ccclass("ScreenAdapt")
 * 	export class ScreenAdapt extends AdaptMgr {
 * 		start() {
 * 			view.setResizeCallback(() => {
 * 				this.adpat(this.uiAdapt.bind(this));
 * 			});
 * 		}
 *
 * 		uiAdapt(width: number, height: number) {
 * 			// 具体UI适配方案，需要自己实现
 * 		}
 * 	}
 */
@ccclass("AdaptMgr")
export class AdaptMgr extends Component {
	/**
	 * @desc 屏幕适配
	 * @param callback 屏幕适配回调
	 * @param doSetResolution 是否设置分辨率适配策略
	 */
	adpat(callback: Function, doSetResolution: boolean = true) {
		const rect = view.getViewportRect(); //视口
		const isLandscape = rect.width > rect.height;
		if (doSetResolution) {
			if (isLandscape) {
				view.setDesignResolutionSize(1334, 750, ResolutionPolicy.FIXED_HEIGHT);
			} else {
				view.setDesignResolutionSize(750, 1334, ResolutionPolicy.FIXED_WIDTH);
			}
		}
		const { width, height } = view.getVisibleSize();//这里是
		callback && callback(width, height);

		// console.log("AdaptMgr adpat");
	}
}
