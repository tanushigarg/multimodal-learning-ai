import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
    Container, Button, TextField, Typography, Box, Paper, LinearProgress, Alert,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton,
    Dialog, DialogTitle, DialogContent, DialogActions, Stack, styled, CircularProgress,
    FormGroup, FormControlLabel, Checkbox, Tooltip
} from '@mui/material';
import { AddCircleOutline, UploadFile, Delete, Visibility, Description, Close, Quiz as QuizIcon, PhotoCamera } from '@mui/icons-material';
import './ContentManagement.css';
import QuestionBank from './QuestionBank';

const API_BASE_URL = 'http://localhost:5005';

const VisuallyHiddenInput = styled('input')({
    clip: 'rect(0 0 0 0)',
    clipPath: 'inset(50%)',
    height: 1,
    overflow: 'hidden',
    position: 'absolute',
    bottom: 0,
    left: 0,
    whiteSpace: 'nowrap',
    width: 1,
});

const ContentManagement = () => {
    const [videos, setVideos] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [showUploadForm, setShowUploadForm] = useState(false);

    const [selectedFile, setSelectedFile] = useState(null);
    const [selectedThumbnailFile, setSelectedThumbnailFile] = useState(null); // ++ New state for thumbnail
    const [transcriptMode, setTranscriptMode] = useState(null);
    const [transcriptText, setTranscriptText] = useState('');
    const [selectedTags, setSelectedTags] = useState([]);
    
    const [isProcessingTranscriptGen, setIsProcessingTranscriptGen] = useState(false);
    const [isFinalizingUpload, setIsFinalizingUpload] = useState(false);

    // ... (rest of your existing states)
    const [showVideoModal, setShowVideoModal] = useState(false);
    const [videoUrl, setVideoUrl] = useState('');
    const [currentVideoNameForModal, setCurrentVideoNameForModal] = useState('');
    const [showTranscriptModal, setShowTranscriptModal] = useState(false);
    const [transcriptContentForModal, setTranscriptContentForModal] = useState('');
    const [loadingTranscriptModal, setLoadingTranscriptModal] = useState(false); 
    const [allTags, setAllTags] = useState([]);
    const [showQuestionBankModal, setShowQuestionBankModal] = useState(false);
    const [currentVideoForQuestionBank, setCurrentVideoForQuestionBank] = useState('');
    const [questionsForModal, setQuestionsForModal] = useState([]);
    const [isLoadingExistingQB, setIsLoadingExistingQB] = useState(false);
    const [isSavingQuestionBank, setIsSavingQuestionBank] = useState(false);


    const fetchVideos = useCallback(async () => {
        setIsLoading(true); setError('');
        try {
            const response = await axios.get(`${API_BASE_URL}/listVideos`);
            setVideos(response.data.videos || []);
        } catch (err) { setError('Failed to fetch videos.'); } 
        finally { setIsLoading(false); }
    }, []);

    const fetchTags = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/getTags`);
            if (response.data.success) setAllTags(response.data.tags || []);
            else setError(prev => `${prev} ${response.data.error || 'Failed to fetch tags.'}`.trim());
        } catch (err) { setError(prev => `${prev} Failed to fetch tags.`.trim()); }
    }, []);

    useEffect(() => {
        fetchVideos();
        fetchTags();
    }, [fetchVideos, fetchTags]);

    const resetUploadForm = (keepShowFormState = false) => {
        setSelectedFile(null);
        setSelectedThumbnailFile(null); // ++ Reset thumbnail
        setTranscriptMode(null);
        setTranscriptText('');
        setSelectedTags([]);
        if (!keepShowFormState) setShowUploadForm(false);
    };
    
    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file && file.type === "video/mp4") {
            setSelectedFile(file);
            // Reset subsequent steps if video changes
            setSelectedThumbnailFile(null);
            setTranscriptMode(null); 
            setTranscriptText(''); 
        } else {
            setSelectedFile(null);
            setSelectedThumbnailFile(null);
            setTranscriptMode(null);
            setTranscriptText('');
            if (file) setError("Please select an MP4 video file.");
        }
        setError(''); setSuccessMessage('');
        event.target.value = null; // Allows selecting the same file again
    };

    // ++ New handler for thumbnail file
    const handleThumbnailFileChange = (event) => {
        const file = event.target.files[0];
        // Allow PNG or JPG/JPEG
        if (file && (file.type === "image/png" || file.type === "image/jpeg")) {
            setSelectedThumbnailFile(file);
            setError('');
        } else {
            setSelectedThumbnailFile(null);
            if (file) setError("Please select a PNG or JPG/JPEG thumbnail image.");
        }
        event.target.value = null; // Allows selecting the same file again
    };

    const handleTagChange = (event) => {
        const { value, checked } = event.target;
        setSelectedTags(prev => checked ? [...prev, value] : prev.filter(tag => tag !== value));
    };

    const handleTranscriptModeChange = (mode) => {
        setTranscriptMode(mode);
        setTranscriptText(''); 
    };
    
    const handleTranscriptTextChange = (text) => {
        setTranscriptText(text);
    };

    const handleAutoGenerateTranscript = async () => {
        if (!selectedFile) return;
        handleTranscriptModeChange('auto');
        setIsProcessingTranscriptGen(true);
        setError(''); setSuccessMessage('');
        const formData = new FormData();
        formData.append('video', selectedFile);
        try {
            const response = await axios.post(`${API_BASE_URL}/autogenerateTranscript`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setTranscriptText(response.data.transcript || '');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to auto-generate transcript.');
            setTranscriptText('');
        } finally {
            setIsProcessingTranscriptGen(false);
        }
    };
    
    const cancelEntireUploadProcess = () => {
        resetUploadForm(false);
        setError(''); setSuccessMessage('');
    };
    
    const generateFreshQuestionBankForVideo = async (videoName) => {
        try {
            const llmResponse = await axios.post(`${API_BASE_URL}/generateVideoQuestionBank`, { video_name: videoName });
            if (llmResponse.data.success && llmResponse.data.quiz) {
                setQuestionsForModal(llmResponse.data.quiz);
                setCurrentVideoForQuestionBank(videoName); 
                setShowQuestionBankModal(true);
            } else {
                setError(llmResponse.data.error || `LLM failed to generate question bank for ${videoName}.`);
            }
        } catch (llmErr) {
            setError(llmErr.response?.data?.error || `Failed to generate question bank from LLM for ${videoName}. Ensure transcript exists.`);
        }
    };

    const handleFinalizeUploadAndGenerateQB = async () => {
        // Thumbnail is optional, so no direct check here for it, but it will be included if selected.
        if (!selectedFile || transcriptText.trim() === '' || !transcriptMode || selectedTags.length === 0) {
            setError('Video, Tags, Transcript Mode, and Transcript Text are required.');
            return;
        }

        setIsFinalizingUpload(true);
        setError(''); setSuccessMessage('');
        let uploadedFilename = '';

        try {
            const formData = new FormData();
            formData.append('video', selectedFile);
            formData.append('transcript', transcriptText);
            formData.append('tags', selectedTags.join(','));
            if (selectedThumbnailFile) { // ++ Add thumbnail to FormData if selected
                formData.append('thumbnail', selectedThumbnailFile);
            }
            
            const uploadResponse = await axios.post(`${API_BASE_URL}/uploadContentWithTranscript`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            uploadedFilename = uploadResponse.data.filename || selectedFile.name.replace(/\.[^/.]+$/, "");
            
            await generateFreshQuestionBankForVideo(uploadedFilename);
            
        } catch (err) {
            setError(err.response?.data?.error || err.message || "An error occurred during file upload.");
            setIsFinalizingUpload(false); 
        }
    };
    
    const handleLoadExistingQuestionBank = async (videoName) => {
        setCurrentVideoForQuestionBank(videoName);
        setIsLoadingExistingQB(true);
        setError(''); setSuccessMessage('');
        try {
            const loadResponse = await axios.get(`${API_BASE_URL}/getQuestionBank/${videoName}`);
            if (loadResponse.data.success && loadResponse.data.quiz) {
                setQuestionsForModal(loadResponse.data.quiz);
                setShowQuestionBankModal(true);
            } else {
                await generateFreshQuestionBankForVideo(videoName);
            }
        } catch (err) {
            if (err.response && err.response.status === 404) {
                await generateFreshQuestionBankForVideo(videoName);
            } else {
                setError(err.response?.data?.error || `Failed to process question bank for "${videoName}". ${err.message}`);
            }
        } finally {
            setIsLoadingExistingQB(false);
        }
    };

    const handleSaveQuestionBankFromModal = async (questionsFromModal) => {
        setIsSavingQuestionBank(true);
        try {
            const response = await axios.post(`${API_BASE_URL}/saveVideoQuestionBank`, {
                video_name: currentVideoForQuestionBank, question_bank: questionsFromModal
            });
            if (response.data.success) {
                alert(response.data.message || "Question bank saved!");
                setShowQuestionBankModal(false);
                if (isFinalizingUpload) { 
                    setSuccessMessage(`Process complete! Content "${currentVideoForQuestionBank}" and its question bank are saved.`);
                    fetchVideos(); 
                    resetUploadForm(true); // Keep form open to show success message
                }
            } else {
                alert(`Failed to save QB: ${response.data.error || "Unknown error."}`);
            }
        } catch (err) {
            alert(`Error saving QB: ${err.response?.data?.error || err.message}`);
        } finally {
            setIsSavingQuestionBank(false);
            if (isFinalizingUpload) setIsFinalizingUpload(false);
        }
    };

    const handleCloseQuestionBankModal = () => {
        setShowQuestionBankModal(false);
        setQuestionsForModal([]);
        if (isFinalizingUpload) {
            setError("Question bank process was not completed. Content files might be uploaded, but the question bank was not saved.");
            fetchVideos(); 
            resetUploadForm(true);
            setIsFinalizingUpload(false);
        }
    };
    
    const handleViewVideo = (filename) => {
        setCurrentVideoNameForModal(filename);
        setVideoUrl(`${API_BASE_URL}/videos/${filename}.mp4`);
        setShowVideoModal(true);
    };

    const handleViewTranscript = async (filename) => {
        setCurrentVideoNameForModal(filename);
        setLoadingTranscriptModal(true);
        setShowTranscriptModal(true);
        setTranscriptContentForModal('');
        try {
            const response = await axios.get(`${API_BASE_URL}/subtitles/${filename}.txt`);
            setTranscriptContentForModal(response.data);
        } catch (err) {
            setTranscriptContentForModal(err.response?.status === 404 ? 'Transcript file not found.' : 'Failed to load transcript.');
        } finally {
            setLoadingTranscriptModal(false);
        }
    };

    const handleDelete = async (filename) => {
        if (window.confirm(`DELETE "${filename}", its transcript, thumbnail, and question bank? This is IRREVERSIBLE.`)) {
            setIsLoading(true);
            setError(''); setSuccessMessage('');
            try {
                await axios.delete(`${API_BASE_URL}/deleteContent/${filename}`);
                setVideos(prevVideos => prevVideos.filter(v => v !== filename));
                setSuccessMessage(`Successfully deleted ${filename}.`);
                if (selectedFile && selectedFile.name.replace(/\.[^/.]+$/, "") === filename) {
                   resetUploadForm(true);
                }
            } catch (err) {
                setError(err.response?.data?.error || `Failed to delete ${filename}.`);
            } finally {
                setIsLoading(false);
            }
        }
    };

    // Thumbnail is optional for this check to enable the "Finalize" button
    const stepsForFinalizeButton = selectedFile && transcriptMode && transcriptText.trim() !== '' && selectedTags.length > 0;

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Typography variant="h4" component="h1" gutterBottom sx={{ textAlign: 'center', fontWeight: 'bold', color: 'primary.main' }}>
                Content Management
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
            {successMessage && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage('')}>{successMessage}</Alert>}
            
            { (isLoading || isProcessingTranscriptGen || isFinalizingUpload || isLoadingExistingQB) && <LinearProgress sx={{ mb: 2 }} /> }

            <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
                <Button
                    variant="contained"
                    startIcon={showUploadForm ? <Close /> : <AddCircleOutline />}
                    onClick={() => {
                        if (showUploadForm) cancelEntireUploadProcess();
                        else { setShowUploadForm(true); resetUploadForm(true); } 
                    }}
                    sx={{ mb: showUploadForm ? 2 : 0 }}
                    disabled={(isProcessingTranscriptGen || isFinalizingUpload || isLoadingExistingQB)}
                    color={showUploadForm ? "warning" : "primary"}
                >
                    {showUploadForm ? 'Cancel Upload Process' : 'Upload New Content'}
                </Button>

                {showUploadForm && (
                    <Box sx={{ mt: 2 }}>
                        <Stack spacing={3}>
                            <Typography variant="h6" component="h2">Upload New Video Content</Typography>
                            
                            {/* Step 1a: Select Video */}
                            <Box>
                                <Typography variant="subtitle1" gutterBottom component="div" sx={{fontWeight:'medium'}}>1. Select MP4 Video*:</Typography>
                                <Button component="label" variant="outlined" fullWidth startIcon={<UploadFile />}
                                    disabled={(isProcessingTranscriptGen || isFinalizingUpload)}
                                    sx={{ p: 2, borderStyle: 'dashed', borderColor: 'primary.main', '&:hover': { borderColor: 'primary.dark' } }}
                                > Click to select MP4 video
                                    <VisuallyHiddenInput type="file" accept=".mp4" onChange={handleFileChange} disabled={(isProcessingTranscriptGen || isFinalizingUpload)}/>
                                </Button>
                                {selectedFile && <Typography variant="caption" display="block" sx={{ mt: 1, color: 'success.main' }}>Video Selected: {selectedFile.name}</Typography>}
                            </Box>

                            {/* ++ Step 1b: Select Thumbnail (Optional) ++ */}
                            {selectedFile && ( // Show thumbnail upload only after video is selected
                                <Box>
                                    <Typography variant="subtitle1" gutterBottom component="div" sx={{fontWeight:'medium'}}>2. Select Thumbnail (PNG or JPG - Optional):</Typography>
                                    <Button component="label" variant="outlined" fullWidth startIcon={<PhotoCamera />}
                                        disabled={(isProcessingTranscriptGen || isFinalizingUpload)}
                                        sx={{ p: 2, borderStyle: 'dashed', borderColor: 'grey.500', '&:hover': { borderColor: 'grey.700' } }}
                                    > Click to select Thumbnail Image
                                        <VisuallyHiddenInput type="file" accept=".png,.jpg,.jpeg" onChange={handleThumbnailFileChange} disabled={(isProcessingTranscriptGen || isFinalizingUpload)}/>
                                    </Button>
                                    {selectedThumbnailFile && <Typography variant="caption" display="block" sx={{ mt: 1, color: 'info.main' }}>Thumbnail Selected: {selectedThumbnailFile.name}</Typography>}
                                </Box>
                            )}


                            {/* Step 2: Tags (now step 3 effectively) */}
                            {selectedFile && (
                                <Box>
                                    <Typography variant="subtitle1" gutterBottom component="div" sx={{fontWeight:'medium'}}>3. Tags (select at least one)*:</Typography>
                                    <Paper variant="outlined" className="tags-list-container" 
                                        sx={{ p: 1, maxHeight: 150, overflowY: 'auto', border: selectedTags.length === 0 && selectedFile ? '1px solid red' : undefined }}
                                    >
                                        <FormGroup>
                                            {allTags.length > 0 ? allTags.map((tag) => (
                                                <FormControlLabel key={tag} control={<Checkbox checked={selectedTags.includes(tag)} onChange={handleTagChange} value={tag} disabled={(isProcessingTranscriptGen || isFinalizingUpload)} size="small" />}
                                                    label={<Typography variant="body2">{tag}</Typography>} />
                                            )) : <Typography variant="caption" sx={{p:1}}>No tags available.</Typography>}
                                        </FormGroup>
                                    </Paper>
                                </Box>
                            )}
                            
                            {/* Step 3: Transcript Option (now step 4) */}
                            {selectedFile && ( 
                                <Box>
                                    <Typography variant="subtitle1" gutterBottom component="div" sx={{fontWeight:'medium'}}>4. Transcript Option*:</Typography>
                                    <Stack direction={{xs: 'column', sm: 'row'}} spacing={2}>
                                        <Button fullWidth variant={transcriptMode === 'manual' ? "contained" : "outlined"} onClick={() => handleTranscriptModeChange('manual')} disabled={(isProcessingTranscriptGen || isFinalizingUpload)}>
                                            Enter Transcript Manually
                                        </Button>
                                        <Button fullWidth variant={transcriptMode === 'auto' ? "contained" : "outlined"} onClick={handleAutoGenerateTranscript} disabled={(isProcessingTranscriptGen || isFinalizingUpload || isProcessingTranscriptGen)}>
                                            {isProcessingTranscriptGen ? <CircularProgress size={24} sx={{mr:1}}/> : null}
                                            Auto-Generate Transcript
                                        </Button>
                                    </Stack>
                                </Box>
                            )}
                            
                            {/* Step 4: Provide Transcript (now step 5) */}
                            {transcriptMode && (
                                <Box>
                                    <Typography variant="subtitle1" gutterBottom component="div" sx={{fontWeight:'medium'}}>
                                        5. {transcriptMode === 'manual' ? 'Paste or Type Transcript*:' : 'Review/Edit Generated Transcript*:'}
                                    </Typography>
                                    <Box sx={{ position: 'relative' }}>
                                        <TextField id="transcript-text" label="Transcript" multiline rows={8} fullWidth value={transcriptText}
                                            onChange={(e) => handleTranscriptTextChange(e.target.value)}
                                            placeholder="Transcript will appear here..."
                                            disabled={isProcessingTranscriptGen || isFinalizingUpload} 
                                            required variant="outlined"
                                        />
                                        {isProcessingTranscriptGen && (
                                            <Box className="transcript-loader-overlay" >
                                                <CircularProgress /> <Typography sx={{ mt: 1 }}>Auto-generating transcript...</Typography>
                                            </Box>
                                        )}
                                    </Box>
                                </Box>
                            )}
                        
                            {/* Step 5: Generate Question Bank (now step 6) */}
                            {stepsForFinalizeButton && ( // Use the updated check
                                <Box mt={1}>
                                    <Typography 
                                        variant="subtitle1" component="h3" gutterBottom 
                                        sx={{ fontWeight:'medium', color: 'common.black', mt: 2, fontSize: '1.1rem' }}
                                    >
                                        6. Generate Quiz Question Bank & Finalize
                                    </Typography>
                                    <Alert severity="info" sx={{mb:1.5}}>
                                        All required content details are ready. Click below to upload files, (optional) thumbnail, generate the question bank, and complete the process. Fields marked with * are mandatory.
                                    </Alert>
                                    <Button
                                        type="button" onClick={handleFinalizeUploadAndGenerateQB} variant="contained" 
                                        sx={{  py: 1.5, fontSize: '1rem', backgroundColor: '#1976d2', '&:hover': { backgroundColor: '#1565c0' } }}
                                        fullWidth
                                        startIcon={isFinalizingUpload ? <CircularProgress size={20} color="inherit"/> : <QuizIcon />}
                                        disabled={isFinalizingUpload || isSavingQuestionBank}
                                    > 
                                        {isFinalizingUpload && !showQuestionBankModal ? 'Processing Files & Generating QB...' : 'Generate Question Bank & Finalize Upload'}
                                    </Button>
                                </Box>
                            )}
                        </Stack>
                    </Box>
                )}
            </Paper>

            {/* Existing Content Table and Modals ... (no changes needed here for thumbnail upload logic) */}
            <Paper elevation={3} sx={{ p: 3 }}>
                <Typography variant="h5" component="h2" gutterBottom sx={{ fontWeight: 'medium', color: 'secondary.main' }}>
                    Existing Content
                </Typography>
                {isLoading && videos.length === 0 ? <Typography>Loading video list...</Typography> : (
                    <TableContainer>
                        <Table sx={{ minWidth: 750 }} aria-label="existing content table">
                             <TableHead><TableRow sx={{ '& th': { fontWeight: 'bold', whiteSpace: 'nowrap' } }}>
                                <TableCell>S.No</TableCell><TableCell>Video Name</TableCell><TableCell align="center">Actions</TableCell>
                            </TableRow></TableHead>
                            <TableBody>
                                {videos.length === 0 && !isLoading && <TableRow><TableCell colSpan={3} align="center">No videos found.</TableCell></TableRow>}
                                {videos.map((videoName, index) => (
                                    <TableRow key={videoName} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                                        <TableCell>{index + 1}</TableCell>
                                        <TableCell sx={{wordBreak: 'break-all'}}>{videoName}</TableCell>
                                        <TableCell align="center">
                                            <Stack direction="row" spacing={0.5} justifyContent="center" flexWrap="wrap">
                                                <Tooltip title="View Video"><IconButton onClick={() => handleViewVideo(videoName)} color="primary" size="small"><Visibility /></IconButton></Tooltip>
                                                <Tooltip title="View Transcript"><IconButton onClick={() => handleViewTranscript(videoName)} color="secondary" size="small"><Description /></IconButton></Tooltip>
                                                <Tooltip title="Load & Edit Question Bank">
                                                    <IconButton onClick={() => handleLoadExistingQuestionBank(videoName)} sx={{color: 'purple'}} size="small" disabled={isLoadingExistingQB && currentVideoForQuestionBank === videoName}>
                                                        {(isLoadingExistingQB && currentVideoForQuestionBank === videoName) ? <CircularProgress size={20} color="inherit"/> : <QuizIcon />}
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete Content"><IconButton onClick={() => handleDelete(videoName)} color="error" size="small" disabled={(isProcessingTranscriptGen || isFinalizingUpload || isLoading || isLoadingExistingQB)}><Delete /></IconButton></Tooltip>
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Paper>

            <Dialog open={showVideoModal} onClose={() => setShowVideoModal(false)} maxWidth="md" fullWidth>
                <DialogTitle>View Video: {currentVideoNameForModal} <IconButton onClick={() => setShowVideoModal(false)} sx={{ position: 'absolute', right: 8, top: 8 }}><Close /></IconButton></DialogTitle>
                <DialogContent dividers sx={{p:1, display:'flex', justifyContent:'center', bgcolor: 'black'}}>{videoUrl ? <video controls autoPlay src={videoUrl} style={{ width: '100%', maxHeight: '80vh' }} /> : <CircularProgress />}</DialogContent>
                <DialogActions><Button onClick={() => setShowVideoModal(false)}>Close</Button></DialogActions>
            </Dialog>

            <Dialog open={showTranscriptModal} onClose={() => setShowTranscriptModal(false)} maxWidth="sm" fullWidth scroll="paper">
                 <DialogTitle>Transcript: {currentVideoNameForModal} <IconButton onClick={() => setShowTranscriptModal(false)} sx={{ position: 'absolute', right: 8, top: 8 }}><Close /></IconButton></DialogTitle>
                <DialogContent dividers>{loadingTranscriptModal ? <CircularProgress sx={{display:'block', margin:'auto'}} /> : <Typography component="pre" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '0.9rem' }}>{transcriptContentForModal}</Typography>}</DialogContent>
                 <DialogActions><Button onClick={() => setShowTranscriptModal(false)}>Close</Button></DialogActions>
            </Dialog>

            {showQuestionBankModal && (
                <QuestionBank
                    open={showQuestionBankModal} onClose={handleCloseQuestionBankModal} initialQuestions={questionsForModal}
                    videoName={currentVideoForQuestionBank} onSave={handleSaveQuestionBankFromModal} isSaving={isSavingQuestionBank}
                />
            )}

        </Container>
    );
};

export default ContentManagement;