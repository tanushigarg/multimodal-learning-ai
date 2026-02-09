// import React, { useState, useEffect } from 'react';
// import {
//     Container, Grid, Paper, Typography, CircularProgress, Alert, Box,
//     Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip,
//     List, ListItem, ListItemText,
//     Accordion, AccordionSummary, AccordionDetails,
//     Tooltip, IconButton
// } from '@mui/material';
// import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
// import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
// import './UserManagement.css';

// const API_BASE_URL = 'http://localhost:5005';

// const MetricHeader = ({ title, count, tooltipText }) => (
//     <Box className="um-metric-header-box">
//         <Typography variant="subtitle1" gutterBottom className="um-metric-header-title">
//             {title} ({count})
//         </Typography>
//         <Tooltip title={tooltipText} placement="top">
//             <IconButton size="small" className="um-metric-header-icon-btn">
//                 <InfoOutlinedIcon fontSize="small" color="action" />
//             </IconButton>
//         </Tooltip>
//     </Box>
// );

// const metricDefinitions = {
//     contentViewed: "Videos fully viewed by the user (viewed till the end).",
//     allSuggestedContent: "All content suggested to the user based on their categories.",
//     suggestedNotViewed: "Content suggested for the user that has not been fully viewed yet.",
//     evaluationPending: "Suggested content that has been fully viewed but for which the user hasn't taken the evaluation quiz yet.",
//     lowScoringContent: "Content (any quiz taken) for which the user's score is less than 8 out of 10."
// };

// const UserManagement = () => {
//     const [userData, setUserData] = useState({});
//     const [userProgress, setUserProgress] = useState({});
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [expandedAccordion, setExpandedAccordion] = useState(false);

//     useEffect(() => {
//         const fetchUserData = async () => {
//             setLoading(true);
//             setError(null);
//             try {
//                 const response = await fetch(`${API_BASE_URL}/getUserData`);
//                 if (!response.ok) throw new Error(`Failed to fetch user data: ${response.status}`);
//                 const data = await response.json();
//                 if (!data.success && data.error) throw new Error(data.error);

//                 setUserData(data.data || {});
//                 const usernames = Object.keys(data.data || {});
//                 const progressData = {};

//                 for (const username of usernames) {
//                     try {
//                         const progressResponse = await fetch(`${API_BASE_URL}/getUserProgress/${username}`);
//                         if (!progressResponse.ok) {
//                             console.error(`Failed to fetch progress for ${username}: ${progressResponse.status}`);
//                             progressData[username] = {
//                                 content_viewed: [], all_suggested_content: [], suggested_not_viewed: [],
//                                 evaluation_pending: [], low_scoring_content: [],
//                             };
//                             continue;
//                         }
//                         const progressResult = await progressResponse.json();
//                         if (progressResult.success && progressResult.data) {
//                             progressData[username] = progressResult.data;
//                         } else {
//                              progressData[username] = { 
//                                 content_viewed: [], all_suggested_content: [], suggested_not_viewed: [],
//                                 evaluation_pending: [], low_scoring_content: [],
//                             };
//                             console.error(`Failed to get progress data for ${username}:`, progressResult.error || "Unknown error");
//                         }
//                     } catch (progressError) {
//                         console.error(`Error fetching progress for ${username}:`, progressError);
//                          progressData[username] = { 
//                             content_viewed: [], all_suggested_content: [], suggested_not_viewed: [],
//                             evaluation_pending: [], low_scoring_content: [],
//                         };
//                     }
//                 }
//                 setUserProgress(progressData);
//             } catch (err) {
//                 setError(`Error loading user data: ${err.message}`);
//                 console.error('API Error:', err);
//             } finally {
//                 setLoading(false);
//             }
//         };
//         fetchUserData();
//     }, []);

//     const handleAccordionChange = (panel) => (event, isExpanded) => {
//         setExpandedAccordion(isExpanded ? panel : false);
//     };

//     const formatCategoryChips = (categories) => {
//         if (!categories || categories.length === 0) return <Typography variant="caption">None specified</Typography>;
//         const chipColors = {
//             'Students and Young Adults': 'primary', 'First-Time Investors': 'success',
//             'Experienced Investors': 'warning', 'Retirees': 'info'
//         };
//         return categories.map((category, index) => (
//             <Chip key={index} label={category} color={chipColors[category] || 'default'}
//                   size="small" sx={{ mr: 0.5, mb: 0.5 }} />
//         ));
//     };

//     const needsIntervention = (username) => {
//         const progress = userProgress[username];
//         if (!progress) return false;
        
//         const hasNotViewedAnySuggested = (!progress.content_viewed || progress.content_viewed.length === 0) &&
//                                          (progress.suggested_not_viewed && progress.suggested_not_viewed.length > 0);
        
//         const hasLowScores = progress.low_scoring_content && progress.low_scoring_content.length > 0;
//         const hasPendingEvals = progress.evaluation_pending && progress.evaluation_pending.length > 0;
//         // Check if there is suggested content that is still not viewed even after viewing some other content
//         const hasMoreSuggestedToView = progress.content_viewed && progress.content_viewed.length > 0 &&
//                                        progress.suggested_not_viewed && progress.suggested_not_viewed.length > 0;

//         return hasNotViewedAnySuggested || hasLowScores || hasPendingEvals || hasMoreSuggestedToView;
//     };

//     if (loading) {
//         return (
//             <Box className="um-loading-box">
//                 <CircularProgress />
//                 <Typography className="um-loading-text">Loading user management data...</Typography>
//             </Box>
//         );
//     }
//     if (error) return <Container className="um-container um-error-container"><Alert severity="error">{error}</Alert></Container>;

//     return (
//         <Container className="user-management-container um-container" maxWidth="lg">
//             <Typography variant="h4" component="h1" gutterBottom className="um-dashboard-title">
//                 User Management Dashboard
//             </Typography>

//             {Object.keys(userData).length === 0 ? (
//                 <Alert severity="info" className="um-no-data-alert">No user data available</Alert>
//             ) : (
//                 Object.entries(userData).map(([username, user]) => {
//                     const currentUserProgress = userProgress[username] || {
//                         content_viewed: [], all_suggested_content: [], suggested_not_viewed: [],
//                         evaluation_pending: [], low_scoring_content: []
//                     };

//                     return (
//                         <Accordion key={username} expanded={expandedAccordion === username}
//                                    onChange={handleAccordionChange(username)} className="um-accordion">
//                             <AccordionSummary expandIcon={<ExpandMoreIcon />}
//                                             aria-controls={`${username}-content`} id={`${username}-header`}>
//                                 <Grid container alignItems="center" spacing={1}>
//                                     <Grid item xs={12} sm={4}><Typography className="um-accordion-user-name">{user.full_name || username}</Typography></Grid>
//                                     <Grid item xs={12} sm={3}><Typography variant="body2" color="text.secondary">({username})</Typography></Grid>
//                                     <Grid item xs={12} sm={5}><Typography variant="body2" color="text.secondary">Email: {user.email}</Typography></Grid>
//                                 </Grid>
//                             </AccordionSummary>
//                             <AccordionDetails className="um-accordion-details">
//                                 <Grid container spacing={3} className="um-profile-quiz-row">
//                                     <Grid item xs={12} md={6}>
//                                         <Paper elevation={2} className="um-profile-paper um-content-paper">
//                                             <Typography variant="h6" gutterBottom className="um-section-title">User Profile</Typography>
//                                             <TableContainer>
//                                                 <Table size="small">
//                                                     <TableBody>
//                                                         <TableRow><TableCell className="um-table-label">Username</TableCell><TableCell>{username}</TableCell></TableRow>
//                                                         <TableRow><TableCell className="um-table-label">Full Name</TableCell><TableCell>{user.full_name || 'N/A'}</TableCell></TableRow>
//                                                         <TableRow><TableCell className="um-table-label">Email</TableCell><TableCell>{user.email || 'N/A'}</TableCell></TableRow>
//                                                         <TableRow><TableCell className="um-table-label">Categories</TableCell><TableCell>{formatCategoryChips(user.category)}</TableCell></TableRow>
//                                                     </TableBody>
//                                                 </Table>
//                                             </TableContainer>
//                                         </Paper>
//                                     </Grid>
//                                     <Grid item xs={12} md={6}>
//                                         <Paper elevation={2} className="um-quiz-paper um-content-paper">
//                                             <Typography variant="h6" gutterBottom className="um-section-title">Quiz Performance</Typography>
//                                             {user.quiz_scores && Object.keys(user.quiz_scores).length > 0 ? (
//                                                 <TableContainer className="um-quiz-table-container">
//                                                     <Table size="small" stickyHeader>
//                                                         <TableHead><TableRow>
//                                                             <TableCell>Quiz Name</TableCell><TableCell>Score</TableCell>
//                                                             <TableCell>Retries</TableCell><TableCell>Status</TableCell>
//                                                         </TableRow></TableHead>
//                                                         <TableBody>
//                                                             {Object.entries(user.quiz_scores).map(([quizName, quizData]) => (
//                                                                 <TableRow key={quizName}>
//                                                                     <TableCell>{quizName}</TableCell><TableCell>{quizData.score}</TableCell>
//                                                                     <TableCell>{quizData.retries || 0}</TableCell>
//                                                                     <TableCell><Chip label={quizData.score >= 8 ? 'Passed' : 'Needs Improvement'}
//                                                                                     color={quizData.score >= 8 ? 'success' : 'warning'} size="small" /></TableCell>
//                                                                 </TableRow>
//                                                             ))}
//                                                         </TableBody>
//                                                     </Table>
//                                                 </TableContainer>
//                                             ) : (<Typography>No quiz attempts yet.</Typography>)}
//                                         </Paper>
//                                     </Grid>
//                                 </Grid>

//                                 {/*Learning Progress */}
//                                 <Paper elevation={2} className="um-learning-progress-paper um-content-paper">
//                                     <Typography variant="h6" gutterBottom className="um-section-title">Learning Progress</Typography>
//                                     <Grid container spacing={3} className="um-learning-progress-grid">
//                                         <Grid item xs={12} md={4} className="um-lp-grid-item">
//                                             <Paper variant="outlined" className="um-lp-card">
//                                                 <MetricHeader title="Evaluation Pending"
//                                                               count={currentUserProgress.evaluation_pending?.length || 0}
//                                                               tooltipText={metricDefinitions.evaluationPending} />
//                                                 <List dense disablePadding className="um-lp-list">
//                                                     {currentUserProgress.evaluation_pending?.length > 0 ?
//                                                         currentUserProgress.evaluation_pending.map((content, i) => <ListItem key={i} disableGutters><ListItemText primary={content} classes={{ primary: 'um-text-warning' }} /></ListItem>) :
//                                                         <ListItem disableGutters><ListItemText primary="No suggested content pending evaluation." /></ListItem>}
//                                                 </List>
//                                             </Paper>
//                                         </Grid>
//                                         <Grid item xs={12} md={4} className="um-lp-grid-item">
//                                             <Paper variant="outlined" className="um-lp-card">
//                                                 <MetricHeader title="All Suggested Content"
//                                                               count={currentUserProgress.all_suggested_content?.length || 0}
//                                                               tooltipText={metricDefinitions.allSuggestedContent} />
//                                                 <List dense disablePadding className="um-lp-list">
//                                                     {currentUserProgress.all_suggested_content?.length > 0 ?
//                                                         currentUserProgress.all_suggested_content.map((content, i) => <ListItem key={i} disableGutters><ListItemText primary={content} /></ListItem>) :
//                                                         <ListItem disableGutters><ListItemText primary="No content suggested for this user." /></ListItem>}
//                                                 </List>
//                                             </Paper>
//                                         </Grid>
//                                         <Grid item xs={12} md={4} className="um-lp-grid-item">
//                                             <Paper variant="outlined" className="um-lp-card">
//                                                 <MetricHeader title="Low Scoring Content"
//                                                               count={currentUserProgress.low_scoring_content?.length || 0}
//                                                               tooltipText={metricDefinitions.lowScoringContent} />
//                                                 <List dense disablePadding className="um-lp-list">
//                                                     {currentUserProgress.low_scoring_content?.length > 0 ?
//                                                         currentUserProgress.low_scoring_content.map((content, i) => <ListItem key={i} disableGutters><ListItemText primary={content} classes={{ primary: 'um-text-error' }} /></ListItem>) :
//                                                         <ListItem disableGutters><ListItemText primary="Good scores on all evaluated content." classes={{ primary: 'um-text-success' }} /></ListItem>}
//                                                 </List>
//                                             </Paper>
//                                         </Grid>
//                                     </Grid>
//                                 </Paper>

//                                 <Paper
//                                   elevation={2}
//                                   className={`um-recommendations-paper um-content-paper ${
//                                     needsIntervention(username)
//                                         ? 'user-management recommendations-needed'
//                                         : 'user-management recommendations-ok'
//                                   }`}
//                                 >
//                                     {/* Recommended Actions */}
//                                     <Typography variant="h6" gutterBottom className="um-section-title">Recommended Actions</Typography>
//                                     {needsIntervention(username) ? (<Box>
//                                         <Typography variant="subtitle2" component="strong">Suggested actions for {user.full_name || username}:</Typography>
//                                         <List dense disablePadding>
//                                             {(!currentUserProgress.content_viewed || currentUserProgress.content_viewed.length === 0) &&
//                                                 currentUserProgress.suggested_not_viewed && currentUserProgress.suggested_not_viewed.length > 0 && (
//                                                 <ListItem disableGutters><ListItemText primary={<>
//                                                     <Typography component="span" className="um-text-primary">Encourage user to start with suggested content: </Typography>
//                                                     {currentUserProgress.suggested_not_viewed.slice(0, 3).join(', ')}
//                                                     {currentUserProgress.suggested_not_viewed.length > 3 ? ' and more...' : ''}
//                                                 </>} /></ListItem>
//                                             )}
//                                             {currentUserProgress.low_scoring_content && currentUserProgress.low_scoring_content.length > 0 && (
//                                                 <ListItem disableGutters><ListItemText primary={<>
//                                                     <Typography component="span" className="um-text-error">Recommend revisiting content with low scores: </Typography>
//                                                     {currentUserProgress.low_scoring_content.join(', ')}
//                                                 </>} /></ListItem>
//                                             )}
//                                             {currentUserProgress.evaluation_pending && currentUserProgress.evaluation_pending.length > 0 && (
//                                                 <ListItem disableGutters><ListItemText primary={<>
//                                                     <Typography component="span" className="um-text-warning">Encourage completion of pending evaluations for viewed suggested content: </Typography>
//                                                     {currentUserProgress.evaluation_pending.join(', ')}
//                                                 </>} /></ListItem>
//                                             )}
//                                             {currentUserProgress.content_viewed && currentUserProgress.content_viewed.length > 0 &&
//                                                 currentUserProgress.suggested_not_viewed && currentUserProgress.suggested_not_viewed.length > 0 && (
//                                                 <ListItem disableGutters><ListItemText primary={<>
//                                                     <Typography component="span" className="um-text-primary">Suggest exploring remaining suggested content: </Typography>
//                                                     {currentUserProgress.suggested_not_viewed.slice(0,3).join(', ')}
//                                                     {currentUserProgress.suggested_not_viewed.length > 3 ? ' and more...' : ''}
//                                                 </>} /></ListItem>
//                                             )}
//                                         </List>
//                                     </Box>) : (<Typography className="um-text-success um-progressing-well-text">User is progressing well. No specific actions needed at this time.</Typography>)}
//                                 </Paper>
//                             </AccordionDetails>
//                         </Accordion>
//                     )
//                 })
//             )}
//         </Container>
//     );
// };

// export default UserManagement;



import React, { useState, useEffect } from 'react';
import {
    Container, Grid, Paper, Typography, CircularProgress, Alert, Box,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip,
    List, ListItem, ListItemText,
    Accordion, AccordionSummary, AccordionDetails,
    Tooltip, IconButton
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import './UserManagement.css';

const API_BASE_URL = 'http://localhost:5005';

const MetricHeader = ({ title, count, tooltipText }) => (
    <Box className="um-metric-header-box">
        <Typography variant="subtitle1" gutterBottom className="um-metric-header-title">
            {title} ({count})
        </Typography>
        <Tooltip title={tooltipText} placement="top">
            <IconButton size="small" className="um-metric-header-icon-btn">
                <InfoOutlinedIcon fontSize="small" color="action" />
            </IconButton>
        </Tooltip>
    </Box>
);

// UPDATED: Removed unused definitions
const metricDefinitions = {
    allSuggestedContent: "All content suggested to the user based on their categories.",
    evaluationPending: "Suggested content for which the user hasn't taken the evaluation quiz yet.",
    lowScoringContent: "Content for which the user's latest quiz score is less than 8 out of 10."
};

const UserManagement = () => {
    const [userData, setUserData] = useState({});
    const [userProgress, setUserProgress] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [expandedAccordion, setExpandedAccordion] = useState(false);

    useEffect(() => {
        const fetchUserData = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`${API_BASE_URL}/getUserData`);
                if (!response.ok) throw new Error(`Failed to fetch user data: ${response.status}`);
                const data = await response.json();
                if (!data.success && data.error) throw new Error(data.error);

                setUserData(data.data || {});
                const usernames = Object.keys(data.data || {});
                const progressData = {};

                for (const username of usernames) {
                    try {
                        const progressResponse = await fetch(`${API_BASE_URL}/getUserProgress/${username}`);
                        // UPDATED: Simplified default object
                        const defaultProgress = {
                            all_suggested_content: [], evaluation_pending: [], low_scoring_content: []
                        };

                        if (!progressResponse.ok) {
                            console.error(`Failed to fetch progress for ${username}: ${progressResponse.status}`);
                            progressData[username] = defaultProgress;
                            continue;
                        }
                        const progressResult = await progressResponse.json();
                        if (progressResult.success && progressResult.data) {
                            progressData[username] = progressResult.data;
                        } else {
                            progressData[username] = defaultProgress;
                            console.error(`Failed to get progress data for ${username}:`, progressResult.error || "Unknown error");
                        }
                    } catch (progressError) {
                        console.error(`Error fetching progress for ${username}:`, progressError);
                        progressData[username] = {
                            all_suggested_content: [], evaluation_pending: [], low_scoring_content: []
                        };
                    }
                }
                setUserProgress(progressData);
            } catch (err) {
                setError(`Error loading user data: ${err.message}`);
                console.error('API Error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchUserData();
    }, []);

    const handleAccordionChange = (panel) => (event, isExpanded) => {
        setExpandedAccordion(isExpanded ? panel : false);
    };

    const formatCategoryChips = (categories) => {
        if (!categories || categories.length === 0) return <Typography variant="caption">None specified</Typography>;
        const chipColors = {
            'Students and Young Adults': 'primary', 'First-Time Investors': 'success',
            'Experienced Investors': 'warning', 'Retirees': 'info'
        };
        return categories.map((category, index) => (
            <Chip key={index} label={category} color={chipColors[category] || 'default'}
                  size="small" sx={{ mr: 0.5, mb: 0.5 }} />
        ));
    };
    
    // UPDATED: Simplified intervention logic
    const needsIntervention = (username) => {
        const progress = userProgress[username];
        if (!progress) return false;
        
        const hasLowScores = progress.low_scoring_content?.length > 0;
        const hasPendingEvals = progress.evaluation_pending?.length > 0;

        return hasLowScores || hasPendingEvals;
    };

    if (loading) {
        return (
            <Box className="um-loading-box">
                <CircularProgress />
                <Typography className="um-loading-text">Loading user management data...</Typography>
            </Box>
        );
    }
    if (error) return <Container className="um-container um-error-container"><Alert severity="error">{error}</Alert></Container>;

    return (
        <Container className="user-management-container um-container" maxWidth="lg">
            <Typography variant="h4" component="h1" gutterBottom className="um-dashboard-title">
                User Management Dashboard
            </Typography>

            {Object.keys(userData).length === 0 ? (
                <Alert severity="info" className="um-no-data-alert">No user data available</Alert>
            ) : (
                Object.entries(userData).map(([username, user]) => {
                    const currentUserProgress = userProgress[username] || {
                        all_suggested_content: [], evaluation_pending: [], low_scoring_content: []
                    };

                    return (
                        <Accordion key={username} expanded={expandedAccordion === username}
                                   onChange={handleAccordionChange(username)} className="um-accordion">
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}
                                            aria-controls={`${username}-content`} id={`${username}-header`}>
                                <Grid container alignItems="center" spacing={1}>
                                    <Grid item xs={12} sm={4}><Typography className="um-accordion-user-name">{user.full_name || username}</Typography></Grid>
                                    <Grid item xs={12} sm={3}><Typography variant="body2" color="text.secondary">({username})</Typography></Grid>
                                    <Grid item xs={12} sm={5}><Typography variant="body2" color="text.secondary">Email: {user.email}</Typography></Grid>
                                </Grid>
                            </AccordionSummary>
                            <AccordionDetails className="um-accordion-details">
                                <Grid container spacing={3} className="um-profile-quiz-row">
                                    <Grid item xs={12} md={6}>
                                        <Paper elevation={2} className="um-profile-paper um-content-paper">
                                            <Typography variant="h6" gutterBottom className="um-section-title">User Profile</Typography>
                                            <TableContainer>
                                                <Table size="small">
                                                    <TableBody>
                                                        <TableRow><TableCell className="um-table-label">Username</TableCell><TableCell>{username}</TableCell></TableRow>
                                                        <TableRow><TableCell className="um-table-label">Full Name</TableCell><TableCell>{user.full_name || 'N/A'}</TableCell></TableRow>
                                                        <TableRow><TableCell className="um-table-label">Email</TableCell><TableCell>{user.email || 'N/A'}</TableCell></TableRow>
                                                        <TableRow><TableCell className="um-table-label">Categories</TableCell><TableCell>{formatCategoryChips(user.category)}</TableCell></TableRow>
                                                    </TableBody>
                                                </Table>
                                            </TableContainer>
                                        </Paper>
                                    </Grid>
                                    <Grid item xs={12} md={6}>
                                        <Paper elevation={2} className="um-quiz-paper um-content-paper">
                                            <Typography variant="h6" gutterBottom className="um-section-title">Quiz Performance</Typography>
                                            {user.quiz_scores && Object.keys(user.quiz_scores).length > 0 ? (
                                                <TableContainer className="um-quiz-table-container">
                                                    <Table size="small" stickyHeader>
                                                        <TableHead><TableRow>
                                                            <TableCell>Quiz Name</TableCell><TableCell>Score</TableCell>
                                                            <TableCell>Retries</TableCell><TableCell>Status</TableCell>
                                                        </TableRow></TableHead>
                                                        <TableBody>
                                                            {Object.entries(user.quiz_scores).map(([quizName, quizData]) => (
                                                                <TableRow key={quizName}>
                                                                    <TableCell>{quizName}</TableCell><TableCell>{quizData.score}</TableCell>
                                                                    <TableCell>{quizData.retries || 0}</TableCell>
                                                                    <TableCell><Chip label={quizData.score >= 8 ? 'Passed' : 'Needs Improvement'}
                                                                                    color={quizData.score >= 8 ? 'success' : 'warning'} size="small" /></TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </TableContainer>
                                            ) : (<Typography>No quiz attempts yet.</Typography>)}
                                        </Paper>
                                    </Grid>
                                </Grid>

                                {/* Learning Progress - REMOVED contentViewed and suggestedNotViewed */}
                                <Paper elevation={2} className="um-learning-progress-paper um-content-paper">
                                    <Typography variant="h6" gutterBottom className="um-section-title">Learning Progress</Typography>
                                    <Grid container spacing={3} className="um-learning-progress-grid">
                                        <Grid item xs={12} md={4} className="um-lp-grid-item">
                                            <Paper variant="outlined" className="um-lp-card">
                                                <MetricHeader title="Evaluation Pending"
                                                              count={currentUserProgress.evaluation_pending?.length || 0}
                                                              tooltipText={metricDefinitions.evaluationPending} />
                                                <List dense disablePadding className="um-lp-list">
                                                    {currentUserProgress.evaluation_pending?.length > 0 ?
                                                        currentUserProgress.evaluation_pending.map((content, i) => <ListItem key={i} disableGutters><ListItemText primary={content} classes={{ primary: 'um-text-warning' }} /></ListItem>) :
                                                        <ListItem disableGutters><ListItemText primary="No evaluations pending." /></ListItem>}
                                                </List>
                                            </Paper>
                                        </Grid>
                                        <Grid item xs={12} md={4} className="um-lp-grid-item">
                                            <Paper variant="outlined" className="um-lp-card">
                                                <MetricHeader title="All Suggested Content"
                                                              count={currentUserProgress.all_suggested_content?.length || 0}
                                                              tooltipText={metricDefinitions.allSuggestedContent} />
                                                <List dense disablePadding className="um-lp-list">
                                                    {currentUserProgress.all_suggested_content?.length > 0 ?
                                                        currentUserProgress.all_suggested_content.map((content, i) => <ListItem key={i} disableGutters><ListItemText primary={content} /></ListItem>) :
                                                        <ListItem disableGutters><ListItemText primary="No content suggested." /></ListItem>}
                                                </List>
                                            </Paper>
                                        </Grid>
                                        <Grid item xs={12} md={4} className="um-lp-grid-item">
                                            <Paper variant="outlined" className="um-lp-card">
                                                <MetricHeader title="Low Scoring Content"
                                                              count={currentUserProgress.low_scoring_content?.length || 0}
                                                              tooltipText={metricDefinitions.lowScoringContent} />
                                                <List dense disablePadding className="um-lp-list">
                                                    {currentUserProgress.low_scoring_content?.length > 0 ?
                                                        currentUserProgress.low_scoring_content.map((content, i) => <ListItem key={i} disableGutters><ListItemText primary={content} classes={{ primary: 'um-text-error' }} /></ListItem>) :
                                                        <ListItem disableGutters><ListItemText primary="Good scores on all evaluated content." classes={{ primary: 'um-text-success' }} /></ListItem>}
                                                </List>
                                            </Paper>
                                        </Grid>
                                    </Grid>
                                </Paper>

                                <Paper
                                  elevation={2}
                                  className={`um-recommendations-paper um-content-paper ${
                                    needsIntervention(username)
                                        ? 'user-management recommendations-needed'
                                        : 'user-management recommendations-ok'
                                  }`}
                                >
                                    {/* UPDATED: Recommended Actions */}
                                    <Typography variant="h6" gutterBottom className="um-section-title">Recommended Actions</Typography>
                                    {needsIntervention(username) ? (<Box>
                                        <List dense disablePadding>
                                            {currentUserProgress.low_scoring_content?.length > 0 && (
                                                <ListItem disableGutters><ListItemText primary={<>
                                                    <Typography component="span" className="um-text-error">Recommend revisiting content with low scores: </Typography>
                                                    {currentUserProgress.low_scoring_content.join(', ')}
                                                </>} /></ListItem>
                                            )}
                                            {currentUserProgress.evaluation_pending?.length > 0 && (
                                                <ListItem disableGutters><ListItemText primary={<>
                                                    <Typography component="span" className="um-text-warning">Encourage completion of pending evaluations for suggested content: </Typography>
                                                    {currentUserProgress.evaluation_pending.join(', ')}
                                                </>} /></ListItem>
                                            )}
                                        </List>
                                    </Box>) : (<Typography className="um-text-success um-progressing-well-text">User is progressing well. No specific actions needed at this time.</Typography>)}
                                </Paper>
                            </AccordionDetails>
                        </Accordion>
                    )
                })
            )}
        </Container>
    );
};

export default UserManagement;