import { _decorator, Animation, Component, Node, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('Custom')
export class Custom extends Component {
    //目标位置
    @property(Node)
    public CustomPos:Node|null=null;
    @property(Animation)
    public CustomAnimation:Animation|null=null;
    private isMove:boolean;
    private curPostion:Vec3 = new Vec3();
    private targetPostion:Vec3 = new Vec3();
    @property
    public moveSpeed:number = 5; // 移动速度
    
    start() {
        this.isMove=true;
        this.CustomAnimation.play('CustomWalk');
    }

    update(deltaTime: number) {
        if (this.isMove && this.CustomPos) {
            // 获取当前节点的世界坐标
            this.node.getWorldPosition(this.curPostion);
            // 获取目标节点的世界坐标
            this.CustomPos.getWorldPosition(this.targetPostion);
          
            // Move curPostion towards targetPostion at a rate based on deltaTime
            // let newPos = new Vec3();
            // Vec3.slerp(newPos, this.curPostion, this.targetPostion, this.moveSpeed * deltaTime);
            // // 设置世界坐标
            // this.node.setWorldPosition(newPos);
            const moveMaxLength = this.moveSpeed * deltaTime*200;
            let newPos = new Vec3();
            Vec3.moveTowards(newPos, this.curPostion, this.targetPostion, moveMaxLength);
            this.node.setWorldPosition(newPos);
            // 计算当前位置到目标位置的距离
            let currentPos = new Vec3();
            this.node.getWorldPosition(currentPos);
            let direction = new Vec3();
            Vec3.subtract(direction, this.targetPostion, currentPos);
            let distance = Vec3.len(direction);

            // 如果距离很小，说明已经到达目标位置
            if (distance < 10) {
                console.log('finish');
                this.node.setWorldPosition(this.targetPostion);
                this.isMove = false;
                this.CustomAnimation.play('CustomIdle');
                //这个时候也可以直接显示需要剑了
            }

            //   // 计算方向向量
            //   let direction = new Vec3();
            //   Vec3.subtract(direction, this.targetPostion, this.curPostion);
              
            //   // 计算到目标位置的距离
            //   let distance = Vec3.len(direction);
              
            //   // 如果距离很小，说明已经到达目标位置
            //   if (distance < 0.1) {
            //       this.node.setWorldPosition(this.targetPostion);
            //       this.isMove = false;
            //       return;
            //   }
              
            //   // 计算这一帧应该移动的距离
            //   let moveDistance = this.moveSpeed * deltaTime;
              
            //   // 如果移动距离超过剩余距离，直接设置为目标位置
            //   if (moveDistance >= distance) {
            //       this.node.setWorldPosition(this.targetPostion);
            //       this.isMove = false;
            //   } else {
            //       // 归一化方向向量，然后乘以移动距离
            //       direction.normalize();
            //       direction.multiplyScalar(moveDistance);
                  
            //       // 计算新位置
            //       let newPos = new Vec3();
            //       Vec3.add(newPos, this.curPostion, direction);
            //       this.node.setWorldPosition(newPos);
            //   }
        }
    }
}


