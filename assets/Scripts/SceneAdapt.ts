import { _decorator, Component, Label, Node } from 'cc';
import { AdaptMgr } from './Mgr/AdaptMgr';
const { ccclass, property } = _decorator;

@ccclass('SceneAdapt')
export class SceneAdapt extends AdaptMgr {
    @property(Label)
    public money:Label=null;
    private moneyNum:number=0;
    protected update(dt: number): void {
        
    }


    public AddMoney(num:number,scale:number){
        this.moneyNum+=num*scale;
        this.money.string=this.moneyNum.toString();
    }
}


