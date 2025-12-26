import { _decorator,Skeleton, Component, Node, Prefab, instantiate, Vec3, Animation, random, tween, UIOpacity, animation, Quat, Sprite, SpriteFrame, sp } from 'cc';
const { ccclass, property } = _decorator;
import { SceneAdapt } from './SceneAdapt';

type ActorStatus = 'movingIn' | 'onLine' | 'movingOut';
type RoleStatus='Walk'|'Making'|'UpSword';

/**
 * 缓动动画配置接口
 */
interface TweenConfig {
    /** 目标节点 */
    node: Node;
    /** 缓动持续时间（秒） */
    duration: number;
    /** 目标位置（可选） */
    position?: Vec3;
    /** 相对位置变化（可选） */
    positionBy?: Vec3;
    /** 目标旋转（可选，使用欧拉角） */
    rotation?: Vec3;
    /** 相对旋转变化（可选，使用欧拉角） */
    rotationBy?: Vec3;
    /** 目标缩放（可选） */
    scale?: Vec3;
    /** 相对缩放变化（可选） */
    scaleBy?: Vec3;
    /** 目标透明度（0-255，可选） */
    opacity?: number;
    /** 缓动完成后的回调函数（可选） */
    onComplete?: () => void;
    /** 缓动过程中的回调函数（可选） */
    onUpdate?: () => void;
    /** 缓动类型（可选，默认线性） */
    easing?: string;
    /** 重复次数（可选，默认0不重复） */
    repeat?: number;
    /** 是否来回播放（可选，配合repeat使用，默认false） */
    yoyo?: boolean;
}

type ActorState = {
    node: Node;
    anim: Animation | null;
    status: ActorStatus;
    target: Vec3;
    speed: number;
    stayTimer: number;
    waitTIme:number|null;
    isEffectPlaying: boolean; // 标记是否正在播放特效动画
    qipao:Node;
    isTransitioning: boolean; // 标记是否正在过渡状态（防止重复执行）
    slotIndex: number; // 当前分配的槽位索引，-1 表示未分配
    sprite:Sprite;
};

type RoleState={
    node:Node;
    anim:Animation;
    initPos:Vec3;
    status:RoleStatus;
    target:Vec3;
    speed:number;
    qipao:Node;
    curloding:number;
    isMaking:boolean;
    sword:Node;
    spine:sp.Skeleton;

}

type TableState={
    node:Node;
    anim:Animation;
    index:number;
    isMaing:boolean;
}

@ccclass('GameMgr')
export class GameMgr extends Component {
    @property(Prefab)
    public rolePrefab: Prefab | null = null;

    @property
    public moveSpeed: number = 300; // 单位/秒

    @property
    public lineY: number = 0; // 横线的 Y 值（2D 场景）

    @property
    public lineWidth: number = 600; // 横线上整体宽度

    @property
    public stayDuration: number = 2; // 到达横线后停留时间（秒）

    @property(Node)
    public desk:Node|null=null;
    @property(Animation)
    public table:Animation=null;
    @property(Node)
    public tableNode:Node=null;
    @property(SpriteFrame)
    private newSpriteFrame: SpriteFrame = null!;
    @property(Node)
    public firstRole:Node=null;
    @property(Node)
    public BK:Node=null;
    @property(Node)
    public table1:Node=null;
    @property(Node)
    public table2:Node=null;
    @property(SceneAdapt)
    public UIMgr:SceneAdapt;


    private roles:RoleState[]=[];
    private actors: ActorState[] = []; //角色们的状态
    private tables:TableState[]=[];
    public lineSlots: Vec3[] = [];//到达位置的position
    private occupiedSlots: Set<number> = new Set(); // 记录被占用的槽位索引
    private num1:number=0;//改变角色睡觉动画
    private loadSpeed:number=2;
    public scale:number=1;
    protected onLoad(): void {
    
        
        
    }

    start() {
          // 如需自定义处理槽位生成结果，可传入回调
        this.buildLineSlots((kk)=>{

        });
        this.spawnActors();
        //然后先初始化我们的角色
        this.InitRole(this.firstRole);
        this.InitTable(this.table1,0);
        //首先播放role的待机睡觉
        this.roles[0].anim.play();


   
         
    }



    public InitTable(node:Node,i:number){
        const anim=node.getChildByName('tieding').getComponent(Animation);
        this.tables.push({
            node,
            anim,
            index:i,
            isMaing:false,
        }
)
    }

    public InitRole(node:Node){
        const anim=node.getComponent(Animation);
        const target=new Vec3(0,0,0);
        const qipao=node.getChildByName('qipao');
        const sword=node.getChildByName('sword');
        const spine=node.getChildByName('shouqian').getComponent(sp.Skeleton);
        this.roles.push({
            node,
            anim,
            initPos:this.node.position,
            status:null,
            target:target.clone(),
            speed:this.moveSpeed,
            qipao:qipao, 
            curloding:0,
            isMaking:true,
            sword,
            spine,
        }
)
    }


    /**
     *
     * @param onBuilt 回调函数，接收生成后的槽位数组
     */
    public buildLineSlots(onBuilt?: (slots: Vec3[]) => void) {
        // 生成 6 个等距槽位
        const count = 6;
        const startX = -this.lineWidth * 0.5;
        const step = this.lineWidth / (count - 1);
        this.lineSlots = [];
        for (let i = 0; i < count; i++) {
            this.lineSlots.push(new Vec3(startX + step * i, this.lineY, 0));
            console.log(this.lineSlots[i]);
        }
        
        onBuilt?.(this.lineSlots);
    }

    private spawnActors() {
        if (!this.rolePrefab) return;
        for (let i = 0; i < 6; i++) {
            const node = instantiate(this.rolePrefab);
            node.parent = this.BK;
            // 获取角色上的 Animation（如果在子节点上，可改用 getComponentInChildren）
            const anim = node.getComponent(Animation) ?? node.getComponentInChildren(Animation);
            const spawnPos = this.randomOffscreenPos();
            node.setPosition(spawnPos);
            const target = this.lineSlots[i];
            this.actors.push({
                node,
                anim,
                status: 'movingIn',
                target: target.clone(),
                speed: this.moveSpeed,
                stayTimer: this.stayDuration,
                waitTIme:null,
                isEffectPlaying: false,
                qipao:node.getChildByName('qipao'),
                isTransitioning: false,//这个属性指动画是否正在过渡中
                slotIndex: i, // 记录初始分配的槽位索引
                sprite:node.getComponent(Sprite),
            });
            this.actors[i].anim.play('CustomWalk');
            
        }   
        //生成完位置后把desk的位置放在最下面
        this.desk.setParent(this.node   );
        this.desk.setParent(this.BK);
        this.firstRole.setParent(this.node);
        this.table1.setParent(this.node);
    }

    update(deltaTime: number) {
 

        if(this.num1 == 0 && this.getLeftCustomInfo() != -1) {
            this.num1++;
            
            const role = this.roles[0];
            role.anim.play('RoleWalk');
            const leftmostInfo = this.getLeftCustomInfo();
            const targetSlot = this.lineSlots[leftmostInfo];
            const targetPos = targetSlot.clone().add(new Vec3(0, -100, 0));
            
            this.PlayEffetPro({
                node: role.node,
                duration: 1.2,
                position: targetPos,
                onComplete: () => {
                    role.anim.play('RoleIdle');
                    role.qipao.active = true;
                    role.curloding = 0;
                    
                    this.schedule(this.updateMakingProgress, 0.05); 
                }
            });
        }

        
        //这是role逻辑
        for(const role of this.roles){

            if(role.status==='UpSword'){
                const leftmostInfo=this.getLeftCustomInfo();
               if(leftmostInfo!=-1){
                const targetSlot=this.lineSlots[leftmostInfo];
                //这里目标位置会有偏移
                const targetPos=targetSlot.clone().add(new Vec3(0,-100,0));
                role.target=targetPos;
                if(role.target!=null){
                const reached=this.moveTowards(role,role.target,deltaTime);
                if(reached){
                    this.UIMgr.AddMoney(100,this.scale);
                    //金币特效
                    role.spine.setAnimation(0,'shouqian',false);

                    //设置该槽位的顾客走人
                    this.actors[leftmostInfo].status='movingOut';
                    //释放槽位
                    if (this.actors[leftmostInfo].slotIndex !== -1) {
                        this.occupiedSlots.delete(this.actors[leftmostInfo].slotIndex);
                        console.log(`释放槽位 ${this.actors[leftmostInfo].slotIndex}`);
                        this.actors[leftmostInfo].slotIndex = -1; // 重置槽位索引
                    }
                    this.actors[leftmostInfo].anim.play('Customqipao2');
                    role.anim.play('RoleWalk');
                    role.status='Walk';
                    role.sword.active=false;
                }
                //这里开始加载动画  
                // if(reached&&this.num1==1){
                //     this.num1++;
                //     //显示加载圈
                //     role.qipao.active=true;
                //     //开始加载
                //     role.qipao.getChildByName('loading').getComponent(Sprite).fillRange=role.curloding/100;
                //     role.curloding+=this.loadSpeed;
                //     if(role.curloding>=100){
                //         role.qipao.active=false;
                //         // this.num1++;
                //         // //移动到工作台
                //         // role.target=this.table1.worldPosition;
                //         // const reached2=this.moveTowards(role,role.target,deltaTime);   
                //     }
                // }
               }else{//这里就是没有正在online的顾客
                role.target=role.initPos;
                this.moveTowards(role,role.target,deltaTime); 

               }
                
                // this.PlayEffetPro({
                //     node:role.node,
                //     duration:1,
                //     position:role.target,
                    
                    
                // })

               
                }    
            }else if(role.status==='Walk'){
                const targetTable=this.table1.position;
                const targetPos=targetTable.clone().add(new Vec3(-15,50,0));
                role.target=targetPos;
                const reached=this.moveTowards(role,role.target,deltaTime);
                if(reached){
                    role.anim.play('RoleMake');
                    this.tables[0].anim.play('tiekuai');
                    role.status='Making';
                    role.qipao.active=true;
                    this.tables[0].anim.node.active=true;
                }
            }else if(role.status==='Making'){
              // 在 'Making' 状态中添加动画检查
    
    console.log('making');
    
    // 检查并确保动画在播放
    // const animState = role.anim.getState('RoleMake');
    // if (!animState || !animState.isPlaying) {
    //     console.log('重新播放 RoleMake 动画');
    //     role.anim.play('RoleMake');
    // }
    // if(role.isMaking){
    //     role.anim.crossFade('RoleMake',0.3);
    //     role.isMaking=false;
    // }
    
    const loadingBar = role.qipao.getChildByName('loading').getComponent(Sprite);
    
    loadingBar.fillRange = role.curloding / 100;
    role.curloding += this.loadSpeed * 0.7;
    
    if(loadingBar.fillRange >= 1) {
        role.status = 'UpSword';
        role.anim.play('RoleUp');
        this.tables[0].anim.node.active = false;
        role.sword.active = true;
        role.qipao.active=false;
        role.curloding = 0; // 重置进度
        loadingBar.fillRange = 0;
    }
}
            
    


        //这是顾客逻辑
        for (const actor of this.actors) {
            if (actor.status === 'movingIn') {
                
                // actor.anim?.play('CustomWalk');
                const reached = this.moveTowards(actor, actor.target, deltaTime);
                if (reached) {
                    // actor.sprite.spriteFrame=this.newSpriteFrame;
                    // 使用记录的槽位索引，而不是通过位置匹配
                    const slotIndex = actor.slotIndex;
                    if (slotIndex !== -1 && !this.occupiedSlots.has(slotIndex)) {
                        // 位置未被占用，可以占用
                        this.occupiedSlots.add(slotIndex);
                        actor.anim.play('CustomIdle');
                        actor.status = 'onLine';
                        actor.stayTimer = this.stayDuration;
                        //首先用一个动效显示需求
                        // actor.qipao.active=true;
                        actor.anim.play('Customqipao');
                    } else if (slotIndex !== -1 && this.occupiedSlots.has(slotIndex)) {
                        // 位置被占用，重新分配一个空闲位置
                        const newSlot = this.getAvailableSlotIndex();
                        if (newSlot !== -1) {
                            actor.slotIndex = newSlot;
                            actor.target = this.lineSlots[newSlot].clone();
                            // 继续移动，不改变状态
                        } else {
                            // 没有可用位置，等待一下再试
                            console.warn('没有可用的槽位，角色等待中');
                        }
                    }
                }
            } else if (actor.status === 'onLine') {
              
                
                actor.stayTimer=1; // 等待时间  这里可以设置为固定等待时间后变换表情
                // 移除无效和错误的 waitTime 定义
                if (actor.stayTimer <= 0 && !actor.isTransitioning) {
                    // 设置标记，防止重复执行
                    actor.isTransitioning = true;
                    
                    console.log('开始播放 Customqipao2');
                    // 先播放第一个动画
                    if (actor.anim) {
                        actor.anim.play('Customqipao2');
                        console.log('Customqipao2 已播放');
                    }
                    
                    // 延迟播放第二个动画并切换状态
                    this.scheduleOnce(() => {
                        // 释放占用的槽位
                        if (actor.slotIndex !== -1) {
                            this.occupiedSlots.delete(actor.slotIndex);
                            console.log(`释放槽位 ${actor.slotIndex}`);
                            actor.slotIndex = -1; // 重置槽位索引
                        }
                        
                        if (actor.anim) {
                            console.log('开始播放 CustomWalk');
                            actor.anim.play('CustomWalkOut');
                            console.log('CustomWalk 已播放');
                        }
                        actor.status = 'movingOut';
                        actor.isTransitioning = false; // 重置标记
                    }, 1);
                   
                 
                    // actor.target = this.randomOffscreenPos();
                    //这里和试玩游戏中一样 到指定为止后
                }
            } else if (actor.status === 'movingOut') {
                
                // 如果还没有开始播放特效，则开始播放
                if (!actor.isEffectPlaying) {
                    actor.isEffectPlaying = true;
                    this.PlayEffect(actor.node, actor);
                }
            }
        }
    }
 }

    // 1. 将回调函数定义为类的成员方法
private updateMakingProgress() {
    console.log('updateMakingProgress');
    const role = this.roles[0];
    role.curloding += this.loadSpeed;
    role.anim.play('RoleIdle');
    
    const loadingBar = role.qipao.getChildByName('loading').getComponent(Sprite);
    loadingBar.fillRange = Math.min(role.curloding / 100, 1);
    
    if (role.curloding >= 100) {
        role.qipao.active = false;
        // 取消定时器（使用方法引用）
        
        role.status = 'Walk';
        console.log('制作完成，切换到Walk状态');
        role.curloding=0;
        this.unschedule(this.updateMakingProgress);
    }
}
private updateMakingProgeess(roleIndex:Number,status:string){
    
}

    /**
     * 通用的缓动动画方法
     * @param config 缓动配置参数
     * @returns 返回 tween 对象，可以链式调用更多操作
     * 
     * @example
     * // 示例1: 移动到指定位置
     * this.PlayEffetPro({
     *     node: this.tableNode,
     *     duration: 2,
     *     position: new Vec3(100, 200, 0),
     *     onComplete: () => console.log('移动完成')
     * });
     * 
     * // 示例2: 相对移动 + 缩放
     * this.PlayEffetPro({
     *     node: this.tableNode,
     *     duration: 1.5,
     *     positionBy: new Vec3(0, 200, 0),
     *     scale: new Vec3(1.2, 1.2, 1),
     *     onComplete: () => this.tableNode.active = true
     * });
     * 
     * // 示例3: 旋转 + 透明度
     * this.PlayEffetPro({
     *     node: this.tableNode,
     *     duration: 1,
     *     rotation: new Vec3(0, 0, 360),
     *     opacity: 255
     * });
     */
    private PlayEffetPro(config: TweenConfig) {
        const { node, duration, onComplete, onUpdate } = config;
        
        if (!node) {
            console.error('PlayEffetPro: 节点不能为空');
            return;
        }

        if (!duration || duration <= 0) {
            console.error('PlayEffetPro: 持续时间必须大于0');
            return;
        }

        // 创建基础 tween
        let tweenInstance = tween().target(node);

        // 分别处理 to 和 by 类型的属性
        const toProps: any = {};
        const byProps: any = {};
        let hasToProps = false;
        let hasByProps = false;

        // 处理位置（position 和 positionBy 不能同时使用，优先使用 position）
        if (config.position) {
            toProps.position = config.position;
            hasToProps = true;
        } else if (config.positionBy) {
            byProps.position = config.positionBy;
            hasByProps = true;
        }

        // 处理旋转（rotation 和 rotationBy 不能同时使用）
        if (config.rotation) {
            toProps.eulerAngles = config.rotation;
            hasToProps = true;
        } else if (config.rotationBy) {
            byProps.eulerAngles = config.rotationBy;
            hasByProps = true;
        }

        // 处理缩放（scale 和 scaleBy 不能同时使用）
        if (config.scale) {
            toProps.scale = config.scale;
            hasToProps = true;
        } else if (config.scaleBy) {
            byProps.scale = config.scaleBy;
            hasByProps = true;
        }

        // 处理透明度（需要 UIOpacity 组件）
        if (config.opacity !== undefined) {
            const uiOpacity = node.getComponent(UIOpacity);
            if (uiOpacity) {
                toProps.opacity = config.opacity;
                hasToProps = true;
            } else {
                console.warn('PlayEffetPro: 节点没有 UIOpacity 组件，无法设置透明度');
            }
        }

        // 如果设置了重复，需要特殊处理
        if (config.repeat !== undefined && config.repeat > 0 && config.yoyo) {
            // Yoyo 模式：来回播放
            // 保存原始缩放值
            const originalScale = new Vec3();
            node.getScale(originalScale);//原始缩放值
            
            // 构建来回动画序列
            for (let i = 0; i < config.repeat; i++) {
                // 缩小到目标值
                if (hasToProps) {
                    tweenInstance = tweenInstance.to(duration, toProps);
                }
                // 放大回原状
                if (hasToProps && toProps.scale) {
                    tweenInstance = tweenInstance.to(duration, { scale: originalScale });
                }
            }
        } else {
            // 普通模式：先执行 to 类型的缓动
            if (hasToProps) {
                tweenInstance = tweenInstance.to(duration, toProps);
            }

            // 再执行 by 类型的缓动（如果有）
            if (hasByProps) {
                tweenInstance = tweenInstance.by(duration, byProps);
            }

            // 如果设置了简单重复（非 yoyo）
            if (config.repeat !== undefined && config.repeat > 0) {
                // 重复执行相同的动画
                for (let i = 1; i < config.repeat; i++) {
                    if (hasToProps) {
                        tweenInstance = tweenInstance.to(duration, toProps);
                    }
                    if (hasByProps) {
                        tweenInstance = tweenInstance.by(duration, byProps);
                    }
                }
            }
        }

        // 添加更新回调
        if (onUpdate) {
            tweenInstance = tweenInstance.call(onUpdate);
        }

        // 添加完成回调
        if (onComplete) {
            tweenInstance = tweenInstance.call(onComplete);
        }

        // 启动缓动
        tweenInstance.start();

        return tweenInstance;
    }

    private PlayEffect(node:Node, actor:ActorState=null){
        tween()
        .target(node)
        .to(2,{position:new Vec3(0,440.878,0)})
        .by(1,{position:new Vec3(0,200,0)})
        .call(()=>{
            // 动画完成后，重置状态并重新分配入口和目标槽位
            if(actor)
            {
                actor.isEffectPlaying = false;
                actor.status = 'movingIn';
                // 获取一个可用的槽位索引（未被占用的）
                const availableSlotIndex = this.getAvailableSlotIndex();//随机获取一个
                if (availableSlotIndex !== -1) {
                    actor.anim.crossFade('CustomWalk',0.2);
                    actor.slotIndex = availableSlotIndex;
                    actor.target = this.lineSlots[availableSlotIndex].clone();
                } else {
                    // 如果没有可用槽位，随机选择一个（这种情况理论上不应该发生）
                    console.warn('没有可用槽位，随机分配');
                    const randomIndex = Math.floor(Math.random() * this.lineSlots.length);
                    actor.slotIndex = randomIndex;
                    actor.target = this.lineSlots[randomIndex].clone();
                    actor.anim.crossFade('CustomWalk',0.2);
                  
                    
                }
                actor.node.setPosition(this.randomOffscreenPos());
            }
        })
        .start();
    }

    private moveTowards(actor: { node: Node; speed: number }, target: Vec3, dt: number): boolean {
        const current = new Vec3();
        actor.node.getPosition(current);
        const dir = new Vec3();
        Vec3.subtract(dir, target, current);
        const dist = dir.length();
        if (dist < 0.1) {
            actor.node.setPosition(target);
            return true;
        }
        const maxMove = actor.speed * dt;
        if (maxMove >= dist) {
            actor.node.setPosition(target);
            return true;
        }
        dir.normalize();
        dir.multiplyScalar(maxMove);
        Vec3.add(current, current, dir);
        actor.node.setPosition(current);
        return false;
    }

        /**
     * 获取一个可用的槽位索引（未被占用的）
     * @returns 可用的槽位索引，如果没有可用位置返回 -1
     */
    private getAvailableSlotIndex(): number {
        const availableIndices: number[] = [];
        
        // 找出所有未被占用的槽位索引
        for (let i = 0; i < this.lineSlots.length; i++) {
            if (!this.occupiedSlots.has(i)) {
                availableIndices.push(i);
            }
        }
        
        // 如果有可用槽位，随机选择一个
        if (availableIndices.length > 0) {
            const randomIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
            return randomIndex;
        }
        
        // 没有可用槽位
        return -1;
    }

    //获取所有顾客的槽位信息 返回出最小的那个顾客的槽位信息
    private getLeftCustomInfo():number{
        let minIndex=Infinity;
        for(let i=0;i<this.actors.length;i++){
            if(this.actors[i].slotIndex!=-1&&this.actors[i].status=='onLine')
            {
                if(this.actors[i].slotIndex<minIndex){
                    minIndex=this.actors[i].slotIndex;
                }

            }
        }


        return minIndex==Infinity?-1:minIndex;
    }
    private randomOffscreenPos(): Vec3 {
        // 简单假设屏幕包围盒在 [-400,400] X [-300,300]，随机四个方向外 50~150 范围
        const marginMin = 200;
        const marginMax = 300;
        const halfW = 800;
        const halfH = 300;
        const side = Math.floor(Math.random() * 4); // 0 上 1 下 2 左 3 右
        const rand = (min: number, max: number) => min + Math.random() * (max - min);
        switch (side) {
            case 0: // 上
                return new Vec3(rand(-halfW, halfW), halfH + rand(marginMin, marginMax), 0);
            case 1: // 下
                return new Vec3(rand(-halfW,halfW),halfH +rand(marginMin,marginMax),0);
            case 2: // 左
                return new Vec3(-halfW - rand(marginMin, marginMax), rand(80, halfH), 0);
            default: // 右
                return new Vec3(halfW + rand(marginMin, marginMax), rand(80, halfH), 0);
        }
    }

    //ui按钮触发函数
    public UITrigger(){
        //让某个特效触发
        if (!this.table) return;
        
        // 方法1: 使用 once 监听动画播放完成（只监听一次）
        this.table.once(Animation.EventType.FINISHED, () => {
            console.log('Table 动画播放完成！');
            // 在这里执行你的特定逻辑
            this.onTableAnimationFinished(this.tableNode);
        }, this);
        
        // 播放动画
    
        this.table.play('Table');
        
        // 方法2: 如果需要监听所有动画完成事件，可以使用 on
        // this.table.on(Animation.EventType.FINISHED, this.onAnimationFinished, this);
    }
    
    /**
     * 动画播放完成后的回调函数
     */
    private onTableAnimationFinished(node:Node) {
        // 在这里执行动画完成后的特定逻辑
        console.log('执行动画完成后的逻辑');
        // 例如：显示UI、播放音效、触发其他动画等
        // this.showSomeUI();
        // this.playSound();
        // this.triggerNextAnimation();
        switch(node){
            case this.tableNode:
                // console()
                node.active=true;
                // 方法1: 使用 repeat 和 yoyo 实现来回缩放3次
                this.PlayEffetPro({
                    node: node,
                    duration: 0.3, // 每次缩放的持续时间
                    scale: new Vec3(0.7, 0.7, 0.7), // 从当前缩放(1,1,1)到0.5
                    repeat: 1, // 重复3次
                    yoyo: true, // 来回播放（缩小后会自动放大回去）
                    onComplete: () => {
                        console.log('缩放动画完成，恢复原状');
                        // 确保最终状态是原始大小
                        node.setScale(1, 1, 1);
                    }
                });
        break;
    }
}

    /**
     * 查找场景中物体的几种常用方法示例
     */
    private findNodeExamples() {
        // 方法1: 通过节点名称查找（在当前节点及其子节点中查找）
        const nodeByName = this.node.getChildByName('节点名称');
        if (nodeByName) {
            console.log('找到节点:', nodeByName.name);
        }

        // 方法2: 通过路径查找（支持多级路径，用 / 分隔）
        const nodeByPath = this.node.getChildByPath('父节点/子节点/目标节点');
        if (nodeByPath) {
            console.log('通过路径找到节点:', nodeByPath.name);
        }

        // 方法3: 递归查找函数（在整个子树中查找）
        const findNodeRecursive = (parent: Node, name: string): Node | null => {
            if (parent.name === name) {
                return parent;
            }
            for (const child of parent.children) {
                const found = findNodeRecursive(child, name);
                if (found) return found;
            }
            return null;
        };
        const foundNode = findNodeRecursive(this.node, '节点名称');
        if (foundNode) {
            console.log('递归找到节点:', foundNode.name);
        }

        // 方法5: 查找场景根节点（从场景开始查找）
        const scene = this.node.scene;
        const sceneNode = scene.getChildByName('Canvas');
        if (sceneNode) {
            console.log('从场景根节点找到:', sceneNode.name);
        }

        // 方法6: 通过组件类型查找节点
        const nodeWithAnimation = this.node.getComponentInChildren(Animation);
        if (nodeWithAnimation) {
            console.log('找到带 Animation 组件的节点:', nodeWithAnimation.node.name);
        }

        // 方法7: 查找所有同名节点（返回数组）
        const allChildren = this.node.children;
        const matchedNodes = allChildren.filter(child => child.name === '目标名称');
        console.log('找到所有同名节点:', matchedNodes.length);

        // 方法8: 递归查找所有子节点中符合条件的节点
        const findAllNodes = (parent: Node, name: string): Node[] => {
            const results: Node[] = [];
            if (parent.name === name) {
                results.push(parent);
            }
            for (const child of parent.children) {
                results.push(...findAllNodes(child, name));
            }
            return results;
        };
        const allMatched = findAllNodes(this.node, '节点名称');
        console.log('递归找到所有匹配节点:', allMatched);
    }
}