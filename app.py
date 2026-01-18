from flask import Flask, render_template, request, jsonify
import numpy as np

app = Flask(__name__)


@app.route('/')
def index():
    return render_template('index.html')


# API: 计算线性相关性
@app.route('/api/check_independence', methods=['POST'])
def check_independence():
    data = request.json
    vectors = data.get('vectors', [])

    if not vectors:
        return jsonify({'result': '无向量 data'})

    # 将列表转换为 NumPy 矩阵，行转列（因为线性代数中通常列向量组成矩阵）
    matrix = np.array(vectors).T

    # 计算矩阵的秩
    rank = np.linalg.matrix_rank(matrix)
    num_vectors = matrix.shape[1]
    dim = matrix.shape[0]

    # 判断逻辑：如果秩 < 向量个数，则线性相关
    is_independent = rank == num_vectors

    msg = "线性无关 (Linearly Independent)" if is_independent else "线性相关 (Linearly Dependent)"

    return jsonify({
        'is_independent': is_independent,
        'rank': int(rank),
        'message': msg
    })


if __name__ == '__main__':
    app.run(debug=True, port=5000)