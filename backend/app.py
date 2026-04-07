from flask import Flask, jsonify
from flask_cors import CORS
import os
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
from routes.evaluate import evaluate_bp
from routes.learning import learning_bp
from routes.performance import performance_bp
from routes.quiz import quiz_bp
from routes.study_plan import study_plan_bp
from routes.tutor import tutor_bp
from routes.document_rag import document_rag_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(quiz_bp)
app.register_blueprint(evaluate_bp)
app.register_blueprint(study_plan_bp)
app.register_blueprint(tutor_bp)
app.register_blueprint(performance_bp)
app.register_blueprint(learning_bp)
app.register_blueprint(document_rag_bp)


@app.route("/")
def health_check():
    return jsonify({"message": "Smart Learning and Automated Evaluation System API is running"})


@app.errorhandler(404)
def not_found(_error):
    return jsonify({"error": "Route not found"}), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": str(error)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
