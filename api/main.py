# Whisper Testing

import whisper
import os

def mainfunction():
    """
    Generates a transcript from a .mov video file and saves it to a .txt file
    in the same directory as the video.
    The path to the video is specific as per user's clarification.
    """
    try:
        video_base_directory = "/Users/home/Documents/finwing videosss"
        video_base_filename = "admin mode"  # Filename without extension
        video_extension = ".mov"
        
        # Construct the full video filename and path
        full_video_filename = video_base_filename + video_extension  # Results in "admin mode.mov"
        video_file_path = os.path.join(video_base_directory, full_video_filename)
        
        output_dir = video_base_directory 
        transcript_filename = "transcript.txt"
        transcript_file_path = os.path.join(output_dir, transcript_filename)

        print(f"Attempting to process video: {video_file_path}")
        print(f"Transcript will be saved to: {transcript_file_path}")

        # Check if the video file exists
        if not os.path.exists(video_file_path):
            print(f"Error: Video file not found at {video_file_path}")
            print("Please ensure the path and filename are correct, that the file exists,")
            print("and that the script has permission to access this location.")
            return

        print("Loading Whisper model (base)... This might take a moment.")
        model = whisper.load_model("base")
        print("Model loaded.")

        print(f"Starting transcription for {video_file_path}...")
        result = model.transcribe(video_file_path, fp16=False)
        transcript_text = result["text"]
        print("Transcription complete.")

        # Save the transcript to a file
        with open(transcript_file_path, "w", encoding="utf-8") as f:
            f.write(transcript_text)
        
        print(f"Transcript successfully saved to {transcript_file_path}")

    except ImportError:
        print("Error: The 'openai-whisper' library is not installed.")
        print("Please install it by running: pip install openai-whisper")
    except FileNotFoundError: 
        print(f"Error: Could not find the video file specified: {video_file_path}")
        print("This can also happen if ffmpeg is not found or cannot access the file.")
    except Exception as e:
        print(f"An unexpected error occurred: {e}")
        print("Details:")
        print(type(e).__name__, e)
        print("\nMake sure ffmpeg is installed and in your system's PATH.")
        print("You can download ffmpeg from https://ffmpeg.org/download.html")
        print("Also, ensure the video file is not corrupted and is a valid .mov file.")

if __name__ == "__main__":
    mainfunction()