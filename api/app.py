import datetime
import json
from llm_processor import llm_get_query_response, llm_categorize_user, llm_generate_video_question_bank
from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
import os
import uuid
import whisper
from werkzeug.utils import secure_filename
import tempfile
import traceback
import random
from PIL import Image

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://localhost:3000"}})

RESOURCES_FOLDER = "./resources"
VIDEO_DIR = "./resources/videos"
SUBTITLE_DIR = "./resources/subtitles"
THUMBNAILS_DIR = "./resources/thumbnails"

QUESTIONBANK_FOLDER = "./resources/questionbank"


USER_DB_PATH = os.path.join(RESOURCES_FOLDER, "user_database.json")
ADMIN_DB_PATH = os.path.join(RESOURCES_FOLDER, "admin_database.json")
QUESTIONNAIRE_PATH = os.path.join(RESOURCES_FOLDER, "questionairre.json")
CATEGORIES_PATH = os.path.join(RESOURCES_FOLDER, "categories.json")
FEEDBACK_DB_PATH = os.path.join(RESOURCES_FOLDER, "feedback_database.json")
CONTENT_CLASSIFICATION_DB_PATH = os.path.join(RESOURCES_FOLDER, "content_classification.json")



if not os.path.exists(USER_DB_PATH):
    with open(USER_DB_PATH, "w") as f:
        json.dump({}, f)

if not os.path.exists(FEEDBACK_DB_PATH):
    with open(FEEDBACK_DB_PATH, "w") as f:
        json.dump({}, f)

def ensure_dir(directory):
    if not os.path.exists(directory):
        os.makedirs(directory)



#ADMIN

@app.route("/admin-signup", methods=["POST"])
def admin_signup():
    data = request.json
    username = data["username"]
    name = data.get("full_name")
    password = data["password"]
    email = data.get("email") 

    if not os.path.exists(ADMIN_DB_PATH):
        with open(ADMIN_DB_PATH, "w") as f:
            json.dump({}, f)

    with open(ADMIN_DB_PATH, "r+") as f:
        admins = json.load(f)
        if username in admins:
            return jsonify({"success": False, "message": "Admin already exists"})
        admins[username] = {"full_name": name, "password": password, "email": email}
        f.seek(0)
        json.dump(admins, f, indent=2)
        f.truncate()
    return jsonify({"success": True, "message": "Admin registered"})

@app.route("/admin-login", methods=["POST"])
def admin_login():
    data = request.json
    username = data["username"]
    password = data["password"]
    if not os.path.exists(ADMIN_DB_PATH):
        return jsonify({"success": False, "message": "No admin data found"}), 404
    with open(ADMIN_DB_PATH, "r") as f:
        admins = json.load(f)
    if username in admins and admins[username]["password"] == password:
        return jsonify({"success": True, "message": "Login successful"})
    else:
        return jsonify({"success": False, "message": "Invalid credentials"}), 401



@app.route('/videos/<path:filename>')
def serve_video(filename):
    try: return send_from_directory(VIDEO_DIR, filename)
    except Exception as e: return jsonify({"error": str(e)}), 500

@app.route('/subtitles/<path:filename>')
def serve_subtitle(filename):
    try: return send_from_directory(SUBTITLE_DIR, filename)
    except Exception as e: return jsonify({"error": str(e)}), 500

@app.route('/thumbnails/<video_name>.png')
def serve_thumbnail(video_name):
    basename = os.path.basename(video_name)
    filename = f"{basename}.png"

    try:
        if not os.path.isdir(THUMBNAILS_DIR):
            app.logger.error(f"Thumbnails directory '{THUMBNAILS_DIR}' not found or not a directory.")
            abort(500) 

        return send_from_directory(THUMBNAILS_DIR, filename)

    except FileNotFoundError:
        app.logger.info(f"Thumbnail file or path not found: {os.path.join(THUMBNAILS_DIR, filename)}")
        abort(404)
    except Exception as e:
        if hasattr(e, 'code') and e.code == 404:
            app.logger.info(f"Thumbnail not found (werkzeug.exceptions.NotFound): {filename}")
            abort(404)
        else:
            app.logger.error(f"Unexpected error serving thumbnail '{filename}': {str(e)}")
            abort(500)

@app.route('/generateVideoQuestionBank', methods=['POST'])
def generate_video_question_bank():
    try:
        data = request.json
        video_name = data.get("video_name")
        # username = data.get("username") # username not strictly needed for quiz generation from transcript
        if not video_name: return jsonify({"error": "Missing video_name"}), 400
        transcript_path = os.path.join(SUBTITLE_DIR, f"{video_name}.txt")
        if not os.path.exists(transcript_path): return jsonify({"error": "Transcript not found"}), 404
        with open(transcript_path, "r", encoding="utf-8") as f: transcript = f.read()
        quiz = llm_generate_video_question_bank(transcript)
        return jsonify({"success": True, "quiz": quiz})
    except Exception as e:
        print("Error in /generateVideoQuiz:", e); traceback.print_exc()
        return jsonify({"error": "Internal server error"}), 500
    

@app.route('/saveVideoQuestionBank', methods=['POST'])
def save_video_question_bank_route():
    try:
        data = request.json
        video_name = data.get("video_name")
        question_bank = data.get("question_bank")

        if not video_name:
            return jsonify({"success": False, "error": "Missing video_name"}), 400
        if question_bank is None: # Check for None, as empty list can be valid (user deletes all)
            return jsonify({"success": False, "error": "Missing question_bank"}), 400
        if not isinstance(question_bank, list):
            return jsonify({"success": False, "error": "question_bank must be an array"}), 400

        for q_idx, q_item in enumerate(question_bank):
            if not isinstance(q_item, dict) or \
               not q_item.get("question") or not q_item.get("type"):
                return jsonify({"success": False, "error": f"Invalid structure for question at index {q_idx}"}), 400

        ensure_dir(QUESTIONBANK_FOLDER)
        
        safe_video_name = os.path.basename(video_name)
        filename = f"{safe_video_name}.json"
        filepath = os.path.join(QUESTIONBANK_FOLDER, filename)

        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(question_bank, f, indent=4)

        return jsonify({"success": True, "message": f"Question bank for {safe_video_name} saved successfully."})
    except Exception as e:
        print(f"Error in /saveVideoQuestionBank: {e}")
        traceback.print_exc()
        return jsonify({"success": False, "error": "Internal server error saving question bank"}), 500
    
@app.route('/getQuestionBank/<video_name>', methods=['GET'])
def get_question_bank_route(video_name):
    try:
        safe_video_name = os.path.basename(video_name) 
        filename = f"{safe_video_name}.json"
        filepath = os.path.join(QUESTIONBANK_FOLDER, filename)

        if not os.path.exists(filepath):
            return jsonify({"success": False, "error": "Question bank not found"}), 404
        
        with open(filepath, "r", encoding="utf-8") as f:
            question_bank_data = json.load(f)
        
        return jsonify({"success": True, "quiz": question_bank_data})
    except Exception as e:
        print(f"Error in /getQuestionBank for {video_name}: {e}")
        traceback.print_exc()
        return jsonify({"success": False, "error": "Internal server error retrieving question bank"}), 500

@app.route('/getContentStats')
def get_content_stats():
    try:
        with open(FEEDBACK_DB_PATH, 'r') as f: feedback_db = json.load(f)
        return jsonify({"success": True, "data": feedback_db})
    except Exception as e: return jsonify({"error": str(e)}), 500

@app.route('/getUserData')
def get_user_data():
    try:
        with open(USER_DB_PATH, 'r') as f: user_db = json.load(f)
        return jsonify({"success": True, "data": user_db})
    except Exception as e: return jsonify({"error": str(e)}), 500

def get_basename(filename_with_ext):
    if isinstance(filename_with_ext, str):
        return os.path.splitext(filename_with_ext)[0]
    return None

@app.route('/getUserProgress/<username>')
def get_user_progress(username):
    try:
        if not os.path.exists(USER_DB_PATH):
            return jsonify({"success": False, "error": "User database not found."}), 500
        with open(USER_DB_PATH, 'r') as f:
            user_db = json.load(f)
        if username not in user_db:
            return jsonify({"success": False, "error": "User not found"}), 404
        
        user_data = user_db[username]
        quiz_scores_dict = user_data.get('quiz_scores', {}) 
        quiz_taken_basenames = set(quiz_scores_dict.keys())

        # 1. Get all suggested content for the user
        all_suggested_content_original_names = []
        user_categories = user_data.get("category", [])
        if user_categories and os.path.exists(CONTENT_CLASSIFICATION_DB_PATH):
            try:
                with open(CONTENT_CLASSIFICATION_DB_PATH, "r") as f_classify:
                    classification_data = json.load(f_classify)
                temp_suggested_set = set()
                for entry in classification_data:
                    if isinstance(entry, dict) and entry.get('category') in user_categories:
                        videos_for_category = entry.get("videos", [])
                        if isinstance(videos_for_category, list):
                            temp_suggested_set.update(filter(None, videos_for_category))
                all_suggested_content_original_names = list(temp_suggested_set)
            except Exception as e_classify:
                print(f"Error reading content classification for {username}: {e_classify}")
        
        # 2. Calculate Evaluation Pending and create a map for lookup
        evaluation_pending_original_names = []
        basename_to_original_suggested_name = {}
        for original_name in all_suggested_content_original_names:
            basename = get_basename(original_name)
            if not basename: continue
            
            basename_to_original_suggested_name[basename] = original_name

            # Evaluation is pending if a quiz for suggested content has NOT been taken
            if basename not in quiz_taken_basenames:
                evaluation_pending_original_names.append(original_name)
        
        # 3. Calculate Low Scoring Content
        low_scoring_content_for_display = []
        # Score < 8 is considered low
        low_scoring_basenames = {bname for bname, s_data in quiz_scores_dict.items() if s_data.get('score', 10) < 8}
        
        for low_score_bn in low_scoring_basenames:
            # Check if the low-scoring content was part of the suggestions
            if low_score_bn in basename_to_original_suggested_name:
                low_scoring_content_for_display.append(basename_to_original_suggested_name[low_score_bn])
            else:
                low_scoring_content_for_display.append(low_score_bn) 
        
        # 4. Assemble the final data object
        progress_summary_data = {
            "all_suggested_content": all_suggested_content_original_names,
            "evaluation_pending": evaluation_pending_original_names,
            "low_scoring_content": list(set(low_scoring_content_for_display)) 
        }
        
        return jsonify({"success": True, "data": progress_summary_data})
    
    except FileNotFoundError as fnf_error: 
        print(f"FileNotFoundError in getUserProgress for {username}: {str(fnf_error)}")
        traceback.print_exc()
        return jsonify({"success": False, "error": f"A required data file was not found: {fnf_error.filename}"}), 500
    except Exception as e: 
        print(f"Error in getUserProgress for {username}: {str(e)}")
        traceback.print_exc()
        return jsonify({"success": False, "error": "An internal server error occurred."}), 500


def allowed_thumbnail_file(filename):
    ALLOWED_THUMB_EXTENSIONS = {'png', 'jpg', 'jpeg'} # Allow JPG/JPEG for upload
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_THUMB_EXTENSIONS

def allowed_video_file(filename): 
    ALLOWED_VIDEO_EXTENSIONS = {'mp4'}
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_VIDEO_EXTENSIONS


@app.route('/autogenerateTranscript', methods=['POST'])
def autogenerate_transcript():
    if 'video' not in request.files: return jsonify({"error": "No video file part"}), 400
    file = request.files['video']
    if file.filename == '': return jsonify({"error": "No selected file"}), 400
    if file and allowed_video_file(file.filename):
        try:
            model = whisper.load_model("base") 
            with tempfile.NamedTemporaryFile(delete=True, suffix=".mp4") as temp_video:
                file.save(temp_video.name)
                result = model.transcribe(temp_video.name, fp16=False) # Set fp16=True if CUDA is available and you want faster processing
                transcript = result["text"]
            return jsonify({"transcript": transcript})
        except ImportError: 
            return jsonify({"error": "Transcription library (Whisper) not available or not properly installed on server."}), 500
        except Exception as e: 
            return jsonify({"error": f"Transcription failed: {str(e)}"}), 500
    else: return jsonify({"error": "Invalid file type, only MP4 allowed"}), 400


@app.route('/getTags', methods=['GET'])
def get_tags():
    try:
        if not os.path.exists(CATEGORIES_PATH):
            return jsonify({"success": False, "error": "Categories definition file not found."}), 404
        with open(CATEGORIES_PATH, 'r', encoding='utf-8') as f:
            categories_data = json.load(f)
        
        if not isinstance(categories_data, list):
             return jsonify({"success": False, "error": "Categories data is not in expected list format."}), 500

        tag_names = [category.get("name") for category in categories_data if isinstance(category, dict) and category.get("name")]
        return jsonify({"success": True, "tags": tag_names})
    except json.JSONDecodeError:
        return jsonify({"success": False, "error": "Error decoding categories JSON."}), 500
    except Exception as e:
        print(f"Error in /getTags: {str(e)}")
        traceback.print_exc()
        return jsonify({"success": False, "error": "Internal server error while fetching tags."}), 500

@app.route('/uploadContentWithTranscript', methods=['POST'])
def upload_content_with_transcript():
    if 'video' not in request.files:
        return jsonify({"error": "No video file part"}), 400
    if 'transcript' not in request.form:
        return jsonify({"error": "No transcript data provided"}), 400

    video_file = request.files['video']
    # thumbnail file
    thumbnail_file = request.files.get('thumbnail') 

    transcript_text = request.form['transcript']
    tags_str = request.form.get('tags', '')
    selected_tags = [tag.strip() for tag in tags_str.split(',') if tag.strip()] if tags_str else []

    if video_file.filename == '':
        return jsonify({"error": "No selected video file"}), 400
    if not allowed_video_file(video_file.filename): 
        return jsonify({"error": "Invalid video file type, only MP4 allowed"}), 400
    if transcript_text.strip() == '':
        return jsonify({"error": "Transcript cannot be empty"}), 400

    original_video_filename = secure_filename(video_file.filename)
    base_filename, video_file_ext = os.path.splitext(original_video_filename)

    counter = 0
    final_base_filename = base_filename

    while os.path.exists(os.path.join(VIDEO_DIR, f"{final_base_filename}{video_file_ext}")):
        counter += 1
        final_base_filename = f"{base_filename}_{counter}"

    video_filename_with_ext = f"{final_base_filename}{video_file_ext}"
    transcript_filename_with_ext = f"{final_base_filename}.txt"
    thumbnail_filename_on_server = f"{final_base_filename}.png" 

    video_path = os.path.join(VIDEO_DIR, video_filename_with_ext)
    transcript_path = os.path.join(SUBTITLE_DIR, transcript_filename_with_ext)
    thumbnail_path = os.path.join(THUMBNAILS_DIR, thumbnail_filename_on_server)
    
    saved_thumbnail = False

    try:
        video_file.save(video_path)
        with open(transcript_path, 'w', encoding='utf-8') as f_transcript:
            f_transcript.write(transcript_text)

        # Handle thumbnail upload
        if thumbnail_file and thumbnail_file.filename != '':
            if allowed_thumbnail_file(thumbnail_file.filename):
                try:
                    img = Image.open(thumbnail_file.stream) 
                    if img.format == 'JPEG' or img.format == 'JPG':
                        img = img.convert("RGBA") 
                    img.save(thumbnail_path, "PNG")
                    saved_thumbnail = True
                    app.logger.info(f"Thumbnail uploaded and saved as PNG: {thumbnail_path}")
                except Exception as e_img:
                    app.logger.error(f"Error processing/saving thumbnail: {e_img}")
                    return jsonify({"error": f"Could not process thumbnail: {str(e_img)}"}), 500
            else:
                return jsonify({"error": "Invalid thumbnail file type. Only PNG or JPG allowed."}), 400
                app.logger.warning(f"Invalid thumbnail file type received: {thumbnail_file.filename}, skipping thumbnail save.")

        classification_data = []
        if os.path.exists(CONTENT_CLASSIFICATION_DB_PATH):
            try:
                with open(CONTENT_CLASSIFICATION_DB_PATH, 'r', encoding='utf-8') as ccf_read:
                    classification_data = json.load(ccf_read)
                if not isinstance(classification_data, list):
                    classification_data = []
            except json.JSONDecodeError:
                classification_data = []
        
        existing_categories_map = {item['category']: item for item in classification_data if isinstance(item, dict) and 'category' in item}
        for tag_name in selected_tags:
            if tag_name in existing_categories_map:
                category_obj = existing_categories_map[tag_name]
                category_obj.setdefault("videos", [])
                if video_filename_with_ext not in category_obj["videos"]:
                    category_obj["videos"].append(video_filename_with_ext)
            else: 
                new_category_entry = {"category": tag_name, "videos": [video_filename_with_ext]}
                classification_data.append(new_category_entry)
        
        with open(CONTENT_CLASSIFICATION_DB_PATH, 'w', encoding='utf-8') as ccf_write:
            json.dump(classification_data, ccf_write, indent=2)

        message = "Content uploaded successfully"
        if saved_thumbnail:
            message += " with thumbnail."
        else:
            message += " (thumbnail not provided or skipped)."
        return jsonify({"message": message, "filename": final_base_filename}), 201

    except Exception as e:
        if os.path.exists(video_path): os.remove(video_path)
        if os.path.exists(transcript_path): os.remove(transcript_path)
        if saved_thumbnail and os.path.exists(thumbnail_path): os.remove(thumbnail_path) # Clean up if thumbnail was saved before error
        traceback.print_exc()
        return jsonify({"error": f"Could not save content: {str(e)}"}), 500
    
@app.route('/deleteContent/<string:filename_base>', methods=['DELETE'])
def delete_content(filename_base):
    if '..' in filename_base or '/' in filename_base or '\\' in filename_base:
        return jsonify({"error": "Invalid filename format"}), 400
    
    video_filename_to_remove = f"{filename_base}.mp4" 
    video_path = os.path.join(VIDEO_DIR, video_filename_to_remove)
    transcript_path = os.path.join(SUBTITLE_DIR, f"{filename_base}.txt")
    questionbank_path = os.path.join(QUESTIONBANK_FOLDER, f"{filename_base}.json")
    thumbnail_path = os.path.join(THUMBNAILS_DIR, f"{filename_base}.png") 

    deleted_video_file = False
    deleted_transcript_file = False
    deleted_questionbank_file = False
    deleted_thumbnail_file = False 
    errors = []
    
    try:
        if os.path.exists(video_path):
            os.remove(video_path)
            deleted_video_file = True
        if os.path.exists(transcript_path):
            os.remove(transcript_path)
            deleted_transcript_file = True
        if os.path.exists(questionbank_path):
            os.remove(questionbank_path)
            deleted_questionbank_file = True
        if os.path.exists(thumbnail_path): 
            os.remove(thumbnail_path)
            deleted_thumbnail_file = True
        
        if not any([deleted_video_file, deleted_transcript_file, deleted_questionbank_file, deleted_thumbnail_file]):
            return jsonify({"error": f"Content files for '{filename_base}' not found to delete."}), 404
        
        classification_modified = False
        if os.path.exists(CONTENT_CLASSIFICATION_DB_PATH):
            try:
                with open(CONTENT_CLASSIFICATION_DB_PATH, 'r+', encoding='utf-8') as ccf:
                    content_classification = json.load(ccf)
                    if isinstance(content_classification, list):
                        updated_classification = []
                        for category_obj in content_classification:
                            if isinstance(category_obj, dict) and "videos" in category_obj and isinstance(category_obj["videos"], list):
                                original_video_count = len(category_obj["videos"])
                                category_obj["videos"] = [v for v in category_obj["videos"] if v != video_filename_to_remove]
                                if len(category_obj["videos"]) < original_video_count:
                                    classification_modified = True
                            updated_classification.append(category_obj)
                        
                        if classification_modified:
                            ccf.seek(0)
                            json.dump(updated_classification, ccf, indent=2)
                            ccf.truncate()
            except json.JSONDecodeError:
                errors.append("Error decoding content_classification.json during update.")
            except Exception as e_classify:
                errors.append(f"Error updating content_classification.json: {str(e_classify)}")
        
        message = f"Content '{filename_base}' files processed for deletion."
        if deleted_video_file: message += " Video file deleted."
        if deleted_transcript_file: message += " Transcript file deleted."
        if deleted_questionbank_file: message += " Questionbank file deleted."
        if deleted_thumbnail_file: message += " Thumbnail file deleted." # Add to message
        if classification_modified: message += " Classification updated."
        if errors: message += f" Encountered issues: {', '.join(errors)}"
        
        return jsonify({"message": message}), 200
        
    except OSError as e_os:
        errors.append(f"OS error during file deletion: {e_os.strerror}")
        return jsonify({"error": f"Failed to delete content files: {', '.join(errors)}"}), 500
    except Exception as e_gen:
        traceback.print_exc()
        return jsonify({"error": f"An unexpected error occurred during content deletion: {str(e_gen)}"}), 500





#USER

@app.route("/user-signup", methods=["POST"])
def user_signup():
    data = request.json
    username = data["username"]
    password = data["password"]
    full_name = data.get("full_name") 
    email = data.get("email") 
    with open(USER_DB_PATH, "r+") as f:
        users = json.load(f)
        if username in users:
            return jsonify({"success": False, "message": "User already exists"})
        users[username] = {
            "password": password, "full_name": full_name, "email": email,  
            "category": None, "video_progress": {}, "quiz_scores": {} 
        }
        f.seek(0)
        json.dump(users, f, indent=2)
        f.truncate()
    return jsonify({"success": True, "message": "Signup successful"})

@app.route("/user-login", methods=["POST"])
def user_login():
    data = request.json
    username = data["username"]
    password = data["password"]
    with open(USER_DB_PATH) as f:
        users = json.load(f)
        if username in users and users[username]["password"] == password:
            return jsonify({"success": True, "message": "Login successful"})
        return jsonify({"success": False, "message": "Invalid credentials"})

@app.route("/get-user-signup-survey", methods=["GET"])
def get_user_signup_survey():
    with open(QUESTIONNAIRE_PATH) as f:
        questions = json.load(f)
    return jsonify(questions)

@app.route("/submit-user-signup-survey", methods=["POST"])
def submit_survey():
    try:
        data = request.json
        if not data: return jsonify({"error": "Missing survey data"}), 400
        username = data.get("username")
        responses = data.get("answers")
        if not username: return jsonify({"error": "Missing username"}), 400
        if not responses: return jsonify({"error": "Missing 'responses' in request body"}), 400
        if not os.path.exists(CATEGORIES_PATH): return jsonify({"error": "Category definitions not found"}), 500
        with open(CATEGORIES_PATH, "r") as f: category_descriptions = json.load(f)
        categories = llm_categorize_user(responses, category_descriptions)
        if os.path.exists(USER_DB_PATH):
            with open(USER_DB_PATH, "r+") as f:
                users = json.load(f)
                if username not in users: return jsonify({"error": "User not found"}), 404
                users[username]["category"] = categories 
                f.seek(0); json.dump(users, f, indent=2); f.truncate()
        else: return jsonify({"error": "User database not found"}), 500
        return jsonify({"success": True, "category": categories})
    except Exception as e:
        print("Error in /submit-user-signup-survey:", e); traceback.print_exc()
        return jsonify({"error": "Internal server error"}), 500


@app.route("/get-user-category/<username>", methods=["GET"])
def get_user_category(username):
    with open(USER_DB_PATH) as f:
        users = json.load(f)
        user = users.get(username)
        if user: return jsonify({"category": user.get("category", [])})
        return jsonify({"error": "User not found"}), 404


def _get_videos_by_category_internal(category_name):
    if not category_name:
        raise ValueError("Missing category name")
    try:
        with open(CONTENT_CLASSIFICATION_DB_PATH, 'r') as f:
            classifications = json.load(f)
        if not isinstance(classifications, list):
            raise ValueError("Invalid content classification structure")
        for entry in classifications:
            if not isinstance(entry, dict) or 'category' not in entry or 'videos' not in entry:
                continue
            if entry['category'] == category_name:
                videos = entry['videos']
                return videos if isinstance(videos, list) else []
        return []
    except Exception as e:
        print(f"Error in _get_videos_by_category_internal for {category_name}: {str(e)}")
        raise

@app.route('/getVideosByCategory', methods=['POST'])
def get_videos_by_category_endpoint(): # Renamed to avoid conflict
    data = request.json
    category = data.get("category")
    if not category: return jsonify({"error": "Missing category in request"}), 400
    try:
        videos = _get_videos_by_category_internal(category)
        return jsonify({"videos": videos}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/getRecommendedVideos", methods=["POST"])
def get_recommended_videos():
    data = request.json
    username = data.get("username")
    if not username: return jsonify({"error": "Username is required"}), 400
    try:
        with open(USER_DB_PATH, "r") as f: user_data = json.load(f)
        if username not in user_data: return jsonify({"videos": []}), 200
        user_categories = user_data[username].get("category", [])
        
        recommended_videos = []
        for cat in user_categories:
            try:
                videos_for_cat = _get_videos_by_category_internal(cat)
                recommended_videos.extend(videos_for_cat)
            except Exception as e_cat:
                print(f"Error getting videos for category {cat} in getRecommendedVideos: {e_cat}")

        unique_videos = []
        [unique_videos.append(video) for video in recommended_videos if video not in unique_videos]
        return jsonify({"videos": unique_videos})
    except Exception as e:
        print(f"Error in getRecommendedVideos: {str(e)}"); traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route('/listVideos')
def list_videos():
    try:
        files = os.listdir(VIDEO_DIR)
        videos = [os.path.splitext(f)[0] for f in files if f.endswith('.mp4')]
        return jsonify({"videos": videos})
    except Exception as e: return jsonify({"error": str(e)}), 500

@app.route('/getQuiz', methods=['POST'])
def get_quiz_for_video():
    try:
        data = request.json
        video_name = data.get("video_name")
        # username = data.get("username") 

        if not video_name:
            return jsonify({"success": False, "error": "Missing video_name"}), 400
        
        safe_video_name = os.path.basename(video_name) 
        question_bank_filename = f"{safe_video_name}.json"
        question_bank_filepath = os.path.join(QUESTIONBANK_FOLDER, question_bank_filename)

        if not os.path.exists(question_bank_filepath):
            print(f"Question bank not found for {video_name} at {question_bank_filepath}")
            return jsonify({"success": False, "error": f"Question bank for '{video_name}' not found. Please ensure it has been generated by an admin."}), 404
        
        with open(question_bank_filepath, "r", encoding="utf-8") as f:
            full_question_bank = json.load(f)
        
        if not isinstance(full_question_bank, list) or not full_question_bank:
            return jsonify({"success": False, "error": f"Question bank for '{video_name}' is empty or invalid."}), 500
            
        num_questions_to_select = 10
        if len(full_question_bank) <= num_questions_to_select:
            quiz_questions = random.sample(full_question_bank, len(full_question_bank))
        else:
            quiz_questions = random.sample(full_question_bank, num_questions_to_select) # Randomly select 10 questions
            
        return jsonify({"success": True, "quiz": quiz_questions})

    except Exception as e:
        print(f"Error in /getQuiz for {video_name}: {e}")
        traceback.print_exc()
        return jsonify({"success": False, "error": "Internal server error retrieving quiz"}), 500
    

@app.route('/submitQuiz', methods=['POST'])
def submit_quiz():
    try:
        data = request.json
        username = data.get("username"); video_name = data.get("videoName")
        user_answers = data.get("answers"); questions = data.get("questions")
        if not all([username, video_name, user_answers, questions]):
            return jsonify({"error": "Missing required data"}), 400
        total_questions = len(questions); correct_count = 0; correct_questions = []
        for q in questions:
            q_text = q["question"]; correct_answer = q["correctAnswer"]; user_answer = user_answers.get(q_text)
            if q["type"] == "multi-choice":
                if user_answer and set(user_answer) == set(correct_answer): correct_count += 1; correct_questions.append(q_text)
            else:
                if user_answer == correct_answer: correct_count += 1; correct_questions.append(q_text)
        score = correct_count
        if not os.path.exists(USER_DB_PATH): return jsonify({"error": "User database not found"}), 500
        with open(USER_DB_PATH, "r") as f: users = json.load(f)
        if username not in users: return jsonify({"error": "User not found"}), 404
        if "quiz_scores" not in users[username]: users[username]["quiz_scores"] = {}
        retries = users[username]["quiz_scores"].get(video_name, {}).get("retries", 0) + 1
        users[username]["quiz_scores"][video_name] = {"score": score, "retries": retries}
        with open(USER_DB_PATH, "w") as f: json.dump(users, f, indent=2)
        return jsonify({"success": True, "results": {"score": score, "retries": retries, "total": total_questions, "correctQuestions": correct_questions}})
    except Exception as e:
        print("Error in /submitQuiz:", e); traceback.print_exc()
        return jsonify({"error": "Internal server error"}), 500
    
@app.route('/submitFeedback', methods=['POST'])
def submit_feedback():
    try:
        data = request.json
        video_name = data.get('videoName'); feedback = data.get('feedback')
        with open(FEEDBACK_DB_PATH, 'r+') as f:
            feedback_db = json.load(f)
            if video_name not in feedback_db:
                feedback_db[video_name] = {"times_visited": 0, "relevance_score": {"Very relevant":0, "Somewhat relevant":0, "Neutral":0, "Somewhat irrelevant":0, "Not relevant":0}, "difficulty_score": {"Very easy":0, "Easy":0, "Moderate":0, "Difficult":0, "Very difficult":0}, "user_suggestions": []}
            feedback_db[video_name]["times_visited"] += 1
            relevance = feedback.get('relevance')
            if relevance in feedback_db[video_name]["relevance_score"]: feedback_db[video_name]["relevance_score"][relevance] += 1
            difficulty = feedback.get('difficulty')
            if difficulty in feedback_db[video_name]["difficulty_score"]: feedback_db[video_name]["difficulty_score"][difficulty] += 1
            suggestion = feedback.get('suggestions')
            if suggestion and suggestion.strip(): feedback_db[video_name]["user_suggestions"].append(suggestion.strip())
            f.seek(0); json.dump(feedback_db, f, indent=2); f.truncate()
        return jsonify({"success": True, "message": "Feedback submitted successfully"})
    except Exception as e:
        print(f"Error submitting feedback: {str(e)}"); traceback.print_exc()
        return jsonify({"success": False, "message": f"Error submitting feedback: {str(e)}"}), 500

# User Chatbot
@app.route('/askQuery', methods=['POST'])
def ask_query():
    try:
        data = request.json
        video_name = data.get("video_name")
        query = data.get("query")
        result = llm_get_query_response(query, video_name) 
        return jsonify({"answer": result})
    except Exception as e:
        print("Error in askQuery:", e); traceback.print_exc()
        return jsonify({"error": str(e)}), 500
    

    
if __name__ == "__main__":
    for dir_path in [RESOURCES_FOLDER, VIDEO_DIR, SUBTITLE_DIR, THUMBNAILS_DIR, QUESTIONBANK_FOLDER]:
        ensure_dir(dir_path)

    app.run(debug=True, port=5005)