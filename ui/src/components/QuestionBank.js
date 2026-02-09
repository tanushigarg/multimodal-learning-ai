import React, { useState, useEffect, useCallback } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, IconButton,
    Select, MenuItem, FormControl, InputLabel, Box, Typography, Paper,
    RadioGroup, FormControlLabel, Radio, Checkbox, CircularProgress, Tooltip
} from '@mui/material';
import FormGroup from '@mui/material/FormGroup'; // Ensure FormGroup is imported if used for multi-choice
import { Edit, Delete, AddCircleOutline, Save, Cancel, Close } from '@mui/icons-material';
import { v4 as uuidv4 } from 'uuid';
import './QuestionBank.css'; // Make sure this is imported

const QuestionBank = ({ open, onClose, initialQuestions, videoName, onSave, isSaving }) => {
    const [questions, setQuestions] = useState([]);
    const [editingQuestionId, setEditingQuestionId] = useState(null);
    const [currentEditData, setCurrentEditData] = useState(null);

    useEffect(() => {
        if (open) {
            setQuestions(initialQuestions ? initialQuestions.map(q => ({ ...q, id: uuidv4() })) : []);
            setEditingQuestionId(null);
            setCurrentEditData(null);
        }
    }, [initialQuestions, open]);

    const handleAddNewForm = () => {
        const newQuestionTemplate = {
            id: uuidv4(),
            question: '',
            type: 'single-choice',
            options: ['', ''],
            correctAnswer: '',
        };
        setCurrentEditData(newQuestionTemplate);
        setEditingQuestionId('new');
    };

    const handleEditQuestion = (question) => {
        setCurrentEditData({ ...question });
        setEditingQuestionId(question.id);
    };

    const handleDeleteQuestion = (idToDelete) => {
        setQuestions(prev => prev.filter(q => q.id !== idToDelete));
    };

    const handleSaveEditedQuestion = () => {
        if (!currentEditData) return;

        if (!currentEditData.question.trim()) {
            alert("Question text cannot be empty."); return;
        }
        if (currentEditData.type !== 'yes-no' && currentEditData.options.some(opt => !opt.trim())) {
            alert("Options cannot be empty for single-choice or multi-choice questions."); return;
        }
        if (currentEditData.type === 'single-choice' && !currentEditData.correctAnswer) {
            alert("Please select a correct answer for single-choice question."); return;
        }
        if (currentEditData.type === 'multi-choice' && (!Array.isArray(currentEditData.correctAnswer) || currentEditData.correctAnswer.length === 0)) {
            alert("Please select at least one correct answer for multi-choice question."); return;
        }
        if (currentEditData.type === 'yes-no' && !['Yes', 'No'].includes(currentEditData.correctAnswer)) {
             alert("Please select 'Yes' or 'No' as the correct answer for yes-no question."); return;
        }

        if (editingQuestionId === 'new') {
            setQuestions(prev => [...prev, { ...currentEditData }]);
        } else {
            setQuestions(prev => prev.map(q => q.id === editingQuestionId ? { ...currentEditData } : q));
        }
        setEditingQuestionId(null);
        setCurrentEditData(null);
    };

    const handleCancelEdit = () => {
        setEditingQuestionId(null);
        setCurrentEditData(null);
    };

    const handleQuestionDataChange = useCallback((field, value) => {
        setCurrentEditData(prev => {
            if (!prev) return null;
            const updated = { ...prev, [field]: value };
            if (field === 'type') {
                updated.options = prev.options || [];
                if (value === 'yes-no') {
                    updated.options = ['Yes', 'No'];
                    updated.correctAnswer = 'Yes';
                } else if (value === 'single-choice') {
                    if (Array.isArray(prev.correctAnswer)) {
                        updated.correctAnswer = prev.correctAnswer[0] || (updated.options.length > 0 ? updated.options[0] : '');
                    } else if (prev.correctAnswer !== 'Yes' && prev.correctAnswer !== 'No') {
                        updated.correctAnswer = updated.options.includes(prev.correctAnswer) ? prev.correctAnswer : (updated.options.length > 0 ? updated.options[0] : '');
                    } else {
                        updated.correctAnswer = updated.options.length > 0 ? updated.options[0] : '';
                    }
                    if(updated.options.length === 0 || (updated.options.length === 2 && updated.options[0] === 'Yes' && updated.options[1] === 'No')) {
                        updated.options = ['', ''];
                    }
                } else { // multi-choice
                    if (!Array.isArray(prev.correctAnswer) && prev.correctAnswer) {
                        updated.correctAnswer = [prev.correctAnswer];
                    } else if (!prev.correctAnswer) {
                        updated.correctAnswer = [];
                    }
                     if(updated.options.length === 0 || (updated.options.length === 2 && updated.options[0] === 'Yes' && updated.options[1] === 'No')) {
                        updated.options = ['', ''];
                    }
                }
            }
            return updated;
        });
    }, []);

    const handleOptionTextChange = useCallback((index, newText) => {
        setCurrentEditData(prev => {
            if (!prev) return null;
            const oldOptionText = prev.options[index];
            const newOptions = [...prev.options];
            newOptions[index] = newText;

            let newCorrectAnswer = prev.correctAnswer;
            if (prev.type === 'single-choice' && oldOptionText === prev.correctAnswer) {
                newCorrectAnswer = newText;
            } else if (prev.type === 'multi-choice' && Array.isArray(prev.correctAnswer)) {
                const answerIndex = prev.correctAnswer.indexOf(oldOptionText);
                if (answerIndex > -1) {
                    newCorrectAnswer = [...prev.correctAnswer];
                    newCorrectAnswer[answerIndex] = newText;
                }
            }
            return { ...prev, options: newOptions, correctAnswer: newCorrectAnswer };
        });
    }, []);

    const handleAddOption = useCallback(() => {
        setCurrentEditData(prev => {
            if (!prev) return null;
            return ({ ...prev, options: [...prev.options, ''] })
        });
    }, []);

    const handleRemoveOption = useCallback((indexToRemove) => {
        setCurrentEditData(prev => {
            if (!prev) return null;
            const removedOptionText = prev.options[indexToRemove];
            const newOptions = prev.options.filter((_, i) => i !== indexToRemove);
            
            let newCorrectAnswer = prev.correctAnswer;
            if (prev.type === 'single-choice' && removedOptionText === prev.correctAnswer) {
                newCorrectAnswer = newOptions.length > 0 ? newOptions[0] : '';
            } else if (prev.type === 'multi-choice' && Array.isArray(prev.correctAnswer)) {
                newCorrectAnswer = prev.correctAnswer.filter(ans => ans !== removedOptionText);
            }
            return { ...prev, options: newOptions, correctAnswer: newCorrectAnswer };
        });
    }, []);

    const handleCorrectAnswerChangeForType = useCallback((eventOrValue) => {
        setCurrentEditData(prev => {
            if (!prev) return null;
            let newCorrectAnswer;
            if (prev.type === 'multi-choice') {
                const { value, checked } = eventOrValue.target;
                const currentAnswers = Array.isArray(prev.correctAnswer) ? prev.correctAnswer : [];
                if (checked) {
                    newCorrectAnswer = [...currentAnswers, value];
                } else {
                    newCorrectAnswer = currentAnswers.filter(ans => ans !== value);
                }
            } else {
                newCorrectAnswer = typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value;
            }
            return { ...prev, correctAnswer: newCorrectAnswer };
        });
    }, []);

    const renderQuestionEditForm = () => {
        if (!currentEditData) return null;
        const data = currentEditData;

        return (
            <Paper elevation={3} className="qb-edit-form-paper" sx={{ p: 2, mb: 3, mt:1 }}>
                <Typography variant="h6" gutterBottom>
                    {editingQuestionId === 'new' ? 'Add New Question' : `Editing Question ${questions.findIndex(q=>q.id === editingQuestionId) + 1}`}
                </Typography>
                <TextField
                    fullWidth autoFocus
                    label="Question Text"
                    value={data.question}
                    onChange={(e) => handleQuestionDataChange('question', e.target.value)}
                    margin="normal"
                    multiline rows={2}
                />
                <FormControl fullWidth margin="normal">
                    <InputLabel id={`type-select-label-${data.id}`}>Type</InputLabel>
                    <Select
                        labelId={`type-select-label-${data.id}`}
                        value={data.type}
                        label="Type"
                        onChange={(e) => handleQuestionDataChange('type', e.target.value)}
                    >
                        <MenuItem value="single-choice">Single Choice</MenuItem>
                        <MenuItem value="multi-choice">Multiple Choice</MenuItem>
                        <MenuItem value="yes-no">Yes/No</MenuItem>
                    </Select>
                </FormControl>

                {data.type !== 'yes-no' && (
                    <Box className="qb-edit-options-box" mt={1} mb={1}>
                        <Typography variant="subtitle2" gutterBottom>Options:</Typography>
                        {data.options.map((opt, index) => (
                            <Box key={index} display="flex" alignItems="center" mb={1}>
                                <TextField
                                    sx={{ flexGrow: 1, mr: 1 }}
                                    size="small"
                                    value={opt}
                                    onChange={(e) => handleOptionTextChange(index, e.target.value)}
                                    placeholder={`Option ${index + 1}`}
                                />
                                <Tooltip title="Remove option">
                                    <span>
                                        <IconButton onClick={() => handleRemoveOption(index)} size="small" color="error" disabled={data.options.length <= 1}>
                                            <Delete />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                            </Box>
                        ))}
                        <Button onClick={handleAddOption} startIcon={<AddCircleOutline />} size="small" variant="outlined">
                            Add Option
                        </Button>
                    </Box>
                )}

                <Box className="qb-edit-answer-box" mt={1}>
                    <Typography variant="subtitle2" gutterBottom>Correct Answer:</Typography>
                    {data.type === 'single-choice' && (
                        <RadioGroup value={data.correctAnswer || ''} onChange={handleCorrectAnswerChangeForType} >
                            {data.options.map((opt, index) => (
                                <FormControlLabel key={`${data.id}-opt-${index}`} value={opt} control={<Radio size="small"/>} label={opt || `(Option ${index + 1} is empty)`} disabled={!opt.trim()} />
                            ))}
                        </RadioGroup>
                    )}
                    {data.type === 'multi-choice' && (
                        <FormGroup>
                            {data.options.map((opt, index) => (
                                <FormControlLabel
                                    key={`${data.id}-opt-${index}`}
                                    control={
                                        <Checkbox size="small"
                                            checked={Array.isArray(data.correctAnswer) && data.correctAnswer.includes(opt)}
                                            onChange={handleCorrectAnswerChangeForType}
                                            value={opt}
                                            disabled={!opt.trim()}
                                        />
                                    }
                                    label={opt || `(Option ${index + 1} is empty)`}
                                />
                            ))}
                        </FormGroup>
                    )}
                    {data.type === 'yes-no' && (
                        <RadioGroup value={data.correctAnswer || 'Yes'} onChange={handleCorrectAnswerChangeForType} >
                            <FormControlLabel value="Yes" control={<Radio size="small"/>} label="Yes" />
                            <FormControlLabel value="No" control={<Radio size="small"/>} label="No" />
                        </RadioGroup>
                    )}
                </Box>
                <Box mt={2} display="flex" justifyContent="flex-end">
                    <Button onClick={handleCancelEdit} color="inherit" sx={{ mr: 1 }} startIcon={<Cancel/>}>Cancel</Button>
                    <Button onClick={handleSaveEditedQuestion} variant="contained" color="primary" startIcon={<Save />}>
                        {editingQuestionId === 'new' ? 'Add This Question' : 'Update This Question'}
                    </Button>
                </Box>
            </Paper>
        );
    };

    return (
        <Dialog className="qb-dialog" open={open} onClose={onClose} fullWidth maxWidth="md" scroll="paper" PaperProps={{sx: {minHeight: '80vh'}}}>
            <DialogTitle sx={{ m: 0, p: 2 }}> {/* Removed borderBottom and borderColor from sx, CSS will handle via .qb-dialog */}
                Question Bank for "{videoName}"
                <IconButton
                    aria-label="close"
                    onClick={onClose}
                    sx={{ position: 'absolute', right: 8, top: 8, color: (theme) => theme.palette.grey[500] }}
                >
                    <Close />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers sx={{p:2 }}> {/* Removed backgroundColor from sx, CSS will handle */}
                {editingQuestionId && currentEditData ? (
                    renderQuestionEditForm()
                ) : (
                    <>
                        {questions.map((q, index) => (
                            <Paper key={q.id} elevation={2} className="qb-question-item" sx={{p: 2, mb: 2, '&:hover': {boxShadow: 6}}}>
                                <Box className="qb-question-item-header" display="flex" justifyContent="space-between" alignItems="flex-start">
                                    <Typography className="qb-question-text" variant="subtitle1" component="h4" sx={{ fontWeight: 'medium', flexGrow: 1, pr:1 }}>
                                       {index + 1}. {q.question}
                                    </Typography>
                                    <Box className="qb-question-actions" sx={{flexShrink: 0}}>
                                        <Tooltip title="Edit question">
                                            <IconButton onClick={() => handleEditQuestion(q)} color="primary" size="small"><Edit /></IconButton>
                                        </Tooltip>
                                        <Tooltip title="Delete question">
                                            <IconButton onClick={() => handleDeleteQuestion(q.id)} color="error" size="small"><Delete /></IconButton>
                                        </Tooltip>
                                    </Box>
                                </Box>
                                <Box className="qb-question-details">
                                    <Typography variant="caption" color="textSecondary" display="block">Type: {q.type.replace('-', ' ')}</Typography>
                                    {q.type !== 'yes-no' && q.options && q.options.length > 0 && (
                                        <Box mt={0.5}> {/* Removed pl={1} as qb-question-details handles indent */}
                                            <Typography variant="body2" component="strong">Options:</Typography>
                                            <Box component="ul" className="qb-options-list" sx={{mt:0, mb:0.5}}> {/* Removed pl and listStyleType */}
                                                {q.options.map((opt, i) => <Typography component="li" variant="body2" key={i}>{opt}</Typography>)}
                                            </Box>
                                        </Box>
                                    )}
                                    <Box mt={0.5}> {/* Removed pl={1} */}
                                        <Typography variant="body2" component="strong">
                                            Correct Answer(s): </Typography>
                                        <Typography component="span" className="qb-correct-answer" variant="body2"> {/* Removed sx color/fontWeight, CSS handles */}
                                            {Array.isArray(q.correctAnswer) ? q.correctAnswer.join(', ') : q.correctAnswer}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Paper>
                        ))}
                         <Button
                            startIcon={<AddCircleOutline />}
                            onClick={handleAddNewForm}
                            variant="contained"
                            color="secondary" // This will be styled by .qb-dialog .MuiButton-containedSecondary in CSS
                            sx={{ mt: questions.length > 0 ? 2 : 0, mb:1 }}
                            fullWidth
                        >
                            Add New Question to Bank
                        </Button>
                    </>
                )}
            </DialogContent>
            <DialogActions sx={{p: '16px 24px'}}> {/* Removed borderTop and borderColor from sx, CSS will handle */}
                <Button onClick={onClose} color="inherit">Cancel</Button>
                <Button
                    onClick={() => {
                        if (editingQuestionId && currentEditData) {
                            alert("Please save or cancel the current question edit/addition before saving the entire bank.");
                            return;
                        }
                        const questionsToSave = questions.map(({ id, ...rest }) => rest); // Remove client-side ID
                        onSave(questionsToSave);
                    }}
                    variant="contained"
                    color="primary" // This will be styled by .qb-dialog .MuiButton-containedPrimary in CSS
                    disabled={isSaving || Boolean(editingQuestionId && currentEditData)}
                    startIcon={isSaving ? <CircularProgress size={20} color="inherit" /> : <Save />}
                >
                    {isSaving ? 'Saving...' : 'Save Entire Question Bank'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default QuestionBank;