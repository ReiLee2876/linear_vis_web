/* 线性代数动画引擎
  用于绘制网格、基向量和执行矩阵插值动画
*/

const COLORS = {
    bg: '#000000',
    grid: '#333333',
    axis: '#ffffff',
    iHat: '#00ff00', // 绿色
    jHat: '#ff0000', // 红色
    vec: '#ffff00'   // 黄色
};

// 动画状态管理
let animationId = null;

// 初始化 Canvas 上下文
function initContext(canvasId) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');
    // 设置 Canvas 分辨率
    canvas.width = 800;
    canvas.height = 600;

    // 将原点移动到中心
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const scale = 40; // 40px = 1 unit

    return { canvas, ctx, cx, cy, scale };
}

// 坐标转换：数学坐标 -> Canvas 坐标
function toCanvas(x, y, env) {
    return {
        x: env.cx + x * env.scale,
        y: env.cy - y * env.scale // Canvas Y轴向下，数学Y轴向上
    };
}

// 绘制直线
function drawLine(ctx, p1, p2, color, width=1) {
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
}

// 应用矩阵变换 [a b; c d] * [x; y]
function applyMatrix(matrix, x, y) {
    // matrix = [[a, b], [c, d]] -> x_new = ax + by, y_new = cx + dy
    // 注意：这里矩阵按列向量理解: col1 = [a, c], col2 = [b, d]
    // 我们的输入习惯是: i-hat(a, c), j-hat(b, d)
    // 所以 x_new = m00*x + m01*y
    //      y_new = m10*x + m11*y
    return {
        x: matrix[0][0] * x + matrix[0][1] * y,
        y: matrix[1][0] * x + matrix[1][1] * y
    };
}

// 绘制变换后的网格
function drawGrid(env, matrix, userVec = null) {
    const { ctx, canvas } = env;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 绘制背景
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const range = 20; // 绘制范围 -20 到 20

    // 1. 绘制变形后的网格线
    for (let i = -range; i <= range; i++) {
        // 竖线 (x = i, y 从 -range 到 range)
        let pStart = applyMatrix(matrix, i, -range);
        let pEnd = applyMatrix(matrix, i, range);
        drawLine(ctx, toCanvas(pStart.x, pStart.y, env), toCanvas(pEnd.x, pEnd.y, env), COLORS.grid);

        // 横线 (y = i, x 从 -range 到 range)
        pStart = applyMatrix(matrix, -range, i);
        pEnd = applyMatrix(matrix, range, i);
        drawLine(ctx, toCanvas(pStart.x, pStart.y, env), toCanvas(pEnd.x, pEnd.y, env), COLORS.grid);
    }

    // 2. 绘制轴线 (x=0 和 y=0)
    let origin = applyMatrix(matrix, 0, 0);
    let xTop = applyMatrix(matrix, 0, range);
    let xBot = applyMatrix(matrix, 0, -range);
    let yRight = applyMatrix(matrix, range, 0);
    let yLeft = applyMatrix(matrix, -range, 0);

    // 变换后的Y轴 (x=0)
    drawLine(ctx, toCanvas(xBot.x, xBot.y, env), toCanvas(xTop.x, xTop.y, env), COLORS.axis, 2);
    // 变换后的X轴 (y=0)
    drawLine(ctx, toCanvas(yLeft.x, yLeft.y, env), toCanvas(yRight.x, yRight.y, env), COLORS.axis, 2);

    // 3. 绘制基向量 i-hat (1,0)
    let iHat = applyMatrix(matrix, 1, 0);
    let o = toCanvas(origin.x, origin.y, env);
    let iPos = toCanvas(iHat.x, iHat.y, env);
    drawLine(ctx, o, iPos, COLORS.iHat, 4);

    // 4. 绘制基向量 j-hat (0,1)
    let jHat = applyMatrix(matrix, 0, 1);
    let jPos = toCanvas(jHat.x, jHat.y, env);
    drawLine(ctx, o, jPos, COLORS.jHat, 4);

    // 5. 绘制用户向量 (如果存在)
    if (userVec) {
        let vTrans = applyMatrix(matrix, userVec.x, userVec.y);
        let vPos = toCanvas(vTrans.x, vTrans.y, env);
        drawLine(ctx, o, vPos, COLORS.vec, 4);

        // 画个圆点在终点
        ctx.fillStyle = COLORS.vec;
        ctx.beginPath();
        ctx.arc(vPos.x, vPos.y, 5, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 缓动函数 (使动画更自然)
function easeInOutCubic(t) {
    return t < .5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
}

// --- 栏目二：单一矩阵变换 ---
function runTransformation() {
    const env = initContext('canvasSpace');

    // 获取目标矩阵 (列向量形式)
    const m1_00 = parseFloat(document.getElementById('m1_00').value); // i.x
    const m1_10 = parseFloat(document.getElementById('m1_10').value); // i.y
    const m1_01 = parseFloat(document.getElementById('m1_01').value); // j.x
    const m1_11 = parseFloat(document.getElementById('m1_11').value); // j.y

    const targetMatrix = [
        [m1_00, m1_01],
        [m1_10, m1_11]
    ];

    // 用户向量
    const vx = parseFloat(document.getElementById('test_v_x').value);
    const vy = parseFloat(document.getElementById('test_v_y').value);
    const userVec = {x: vx, y: vy};

    // 动画循环
    let startTime = null;
    const duration = 2000; // ms

    function animate(timestamp) {
        if (!startTime) startTime = timestamp;
        let progress = (timestamp - startTime) / duration;

        if (progress > 1) progress = 1;

        const t = easeInOutCubic(progress);

        // 插值计算当前矩阵: (1-t)*Identity + t*Target
        const currentMatrix = [
            [(1-t)*1 + t*targetMatrix[0][0], (1-t)*0 + t*targetMatrix[0][1]],
            [(1-t)*0 + t*targetMatrix[1][0], (1-t)*1 + t*targetMatrix[1][1]]
        ];

        drawGrid(env, currentMatrix, userVec);

        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    }
    requestAnimationFrame(animate);
}

// --- 栏目三：矩阵乘法 (B then A) ---
function runMatrixMult() {
    const env = initContext('canvasMult');

    // 获取矩阵 B
    const mb = [
        [parseFloat(document.getElementById('mb_00').value), parseFloat(document.getElementById('mb_01').value)],
        [parseFloat(document.getElementById('mb_10').value), parseFloat(document.getElementById('mb_11').value)]
    ];
    // 获取矩阵 A
    const ma = [
        [parseFloat(document.getElementById('ma_00').value), parseFloat(document.getElementById('ma_01').value)],
        [parseFloat(document.getElementById('ma_10').value), parseFloat(document.getElementById('ma_11').value)]
    ];

    // 计算结果矩阵 C = A * B
    const mc = [
        [ma[0][0]*mb[0][0] + ma[0][1]*mb[1][0], ma[0][0]*mb[0][1] + ma[0][1]*mb[1][1]],
        [ma[1][0]*mb[0][0] + ma[1][1]*mb[1][0], ma[1][0]*mb[0][1] + ma[1][1]*mb[1][1]]
    ];

    let startTime = null;
    const durationStep = 2000;

    function animate(timestamp) {
        if (!startTime) startTime = timestamp;
        let totalTime = timestamp - startTime;

        // 两个阶段：0~2s 变 B， 2s~4s 变 C
        let currentMatrix;

        if (totalTime < durationStep) {
            // 第一阶段：I -> B
            let t = easeInOutCubic(totalTime / durationStep);
            currentMatrix = [
                [(1-t)*1 + t*mb[0][0], (1-t)*0 + t*mb[0][1]],
                [(1-t)*0 + t*mb[1][0], (1-t)*1 + t*mb[1][1]]
            ];
        } else if (totalTime < durationStep * 2) {
            // 第二阶段：B -> C (即在B的基础上应用A)
            let t = easeInOutCubic((totalTime - durationStep) / durationStep);
            // 插值从 B 到 C
            currentMatrix = [
                [(1-t)*mb[0][0] + t*mc[0][0], (1-t)*mb[0][1] + t*mc[0][1]],
                [(1-t)*mb[1][0] + t*mc[1][0], (1-t)*mb[1][1] + t*mc[1][1]]
            ];
        } else {
            currentMatrix = mc; // 完成
        }

        drawGrid(env, currentMatrix, null);

        if (totalTime < durationStep * 2) {
            requestAnimationFrame(animate);
        }
    }
    requestAnimationFrame(animate);
}

// 初始绘制一下空网格
function resetCanvas(id) {
    const env = initContext(id);
    const identity = [[1,0],[0,1]];
    drawGrid(env, identity);
}

// 页面加载完成后，初始化 Canvas
document.addEventListener("DOMContentLoaded", () => {
    resetCanvas('canvasSpace');
    resetCanvas('canvasMult');
});