function getVectors() {
    try {
        return JSON.parse(document.getElementById('vectorInput').value);
    } catch (e) {
        alert("JSON格式错误，请检查输入");
        return null;
    }
}

// static/js/vector_viz.js

// ... keep getVectors() ...

function visualizeVectors() {
    const vectors = getVectors();
    if (!vectors || vectors.length === 0) return;

    const data = [];
    const is3D = vectors[0].length === 3;
    const origin = is3D ? {x:[0], y:[0], z:[0]} : {x:[0], y:[0]};

    // 1. 初始化结果向量 (Sum Vector)
    // 拷贝第一个向量作为初始值
    let sumVector = [...vectors[0]];

    // 2. 遍历输入向量进行绘制 和 累加计算
    vectors.forEach((v, index) => {
        // --- 累加计算 (从第二个向量开始加) ---
        if (index > 0) {
            for(let i=0; i<v.length; i++) {
                sumVector[i] += v[i];
            }
        }

        // --- 绘制输入向量 (白色/默认色) ---
        const trace = {
            type: is3D ? 'scatter3d' : 'scatter',
            mode: 'lines+markers',
            x: [0, v[0]],
            y: [0, v[1]],
            line: { width: 5 }, // 普通线宽
            marker: { size: 4 },
            name: `Input v${index+1}`,
            opacity: 0.7 //稍微透明一点，突出结果向量
        };
        if (is3D) trace.z = [0, v[2]];
        data.push(trace);

        // 标记输入向量终点文字
        const head = {
            type: is3D ? 'scatter3d' : 'scatter',
            mode: 'text',
            x: [v[0]], y: [v[1]],
            text: [`v${index+1}`],
            textposition: 'top center',
            showlegend: false,
            textfont: {size: 10, color: '#aaa'}
        };
        if (is3D) head.z = [v[2]];
        data.push(head);
    });

    // 3. 绘制结果向量 (高亮显示 - 青色 Cyan)
    const resultTrace = {
        type: is3D ? 'scatter3d' : 'scatter',
        mode: 'lines+markers',
        x: [0, sumVector[0]],
        y: [0, sumVector[1]],
        line: {
            width: 10,       // 更粗
            color: '#00ffff' // 青色高亮
        },
        marker: { size: 6, color: '#00ffff' },
        name: `Result (Sum)`
    };
    if (is3D) resultTrace.z = [0, sumVector[2]];

    // 把结果向量放到数组最后，确保它绘制在最上层
    data.push(resultTrace);

    // 4. 在图表中添加结果向量的坐标标签
    const resultLabel = {
        type: is3D ? 'scatter3d' : 'scatter',
        mode: 'text',
        x: [sumVector[0]], y: [sumVector[1]],
        text: [`Result<br>${JSON.stringify(sumVector)}`], // 显示具体数值
        textposition: 'top right',
        showlegend: false,
        textfont: {size: 14, color: '#00ffff', family: 'monospace'}
    };
    if (is3D) resultLabel.z = [sumVector[2]];
    data.push(resultLabel);

    // 5. 更新网页左侧的文字显示
    const calcDiv = document.getElementById('calculationResult');
    const calcVal = document.getElementById('calcValue');
    calcDiv.classList.remove('d-none'); // 显示结果框
    calcVal.innerHTML = `[ ${sumVector.join(', ')} ]`; // 显示数值

    // 6. 配置布局
    const layout = {
        template: 'plotly_dark',
        paper_bgcolor: '#000000',
        plot_bgcolor: '#000000',
        scene: {
            aspectmode: 'cube',
            xaxis: {title: 'X', gridcolor: '#333', zerolinecolor: '#666'},
            yaxis: {title: 'Y', gridcolor: '#333', zerolinecolor: '#666'},
            zaxis: {title: 'Z', gridcolor: '#333', zerolinecolor: '#666'},
            camera: {
                eye: {x: 1.5, y: 1.5, z: 1.5} // 调整一下默认视角
            }
        },
        margin: {l:0, r:0, b:0, t:0},
        showlegend: true,
        legend: {x: 0, y: 1, font: {color: '#fff'}}
    };

    Plotly.newPlot('vectorPlot', data, layout);
}

function checkIndependence() {
    const vectors = getVectors();
    if (!vectors) return;

    fetch('/api/check_independence', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({vectors: vectors})
    })
    .then(response => response.json())
    .then(data => {
        const el = document.getElementById('independenceResult');
        el.className = `mt-3 alert ${data.is_independent ? 'alert-success' : 'alert-warning'}`;
        el.classList.remove('d-none');
        el.innerHTML = `<strong>${data.message}</strong><br>矩阵秩 (Rank): ${data.rank}`;
    });
}

// 初始化加载一次
document.addEventListener("DOMContentLoaded", visualizeVectors);