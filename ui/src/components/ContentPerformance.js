import React, { useState, useEffect } from 'react';
import { Pie, Bar } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';
import {
    Container, Grid, Paper, Typography, CircularProgress, Alert, Box,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, List, ListItem, ListItemText,
    Accordion, AccordionSummary, AccordionDetails
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import './ContentPerformance.css'; 

Chart.register(...registerables);

const API_BASE_URL = 'http://localhost:5005';

const ContentPerformance = () => {
    const [contentStats, setContentStats] = useState({});
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [expandedAccordion, setExpandedAccordion] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                const [videosResponse, statsResponse] = await Promise.all([
                    fetch(`${API_BASE_URL}/listVideos`),
                    fetch(`${API_BASE_URL}/getContentStats`)
                ]);

                if (!videosResponse.ok || !statsResponse.ok) {
                    throw new Error("Failed to fetch data from backend");
                }

                const videosData = await videosResponse.json();
                const statsData = await statsResponse.json();

                setVideos(videosData.videos || []);
                setContentStats(statsData.data || {});
            } catch (err) {
                setError(`Error loading data: ${err.message}`);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleAccordionChange = (panel) => (event, isExpanded) => {
        setExpandedAccordion(isExpanded ? panel : false);
    };

    const getMostViewedContent = () => {
        const videosWithStats = videos.filter(video => contentStats[video]);
        return videosWithStats
            .map(video => ({ name: video, count: contentStats[video]?.times_visited || 0 }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    };

    const getChartData = (videoName, dataType) => {
        const data = contentStats[videoName]?.[dataType];
        if (!data || Object.keys(data).length === 0) return null;
        return {
            labels: Object.keys(data),
            datasets: [{
                label: dataType === 'relevance_score' ? 'Relevance Feedback' : 'Difficulty Feedback',
                data: Object.values(data),
                backgroundColor: ['#4BC0C0', '#36A2EB', '#FFCE56', '#FF9F40', '#FF6384', '#C9CBCF', '#9966FF'],
                borderColor: '#fff',
                borderWidth: 1
            }]
        };
    };

    const getVideoViewsBarData = () => {
        const videosWithStats = videos.filter(video => contentStats[video]);
        if (videosWithStats.length === 0) {
            return {
                labels: ['No Data Available'],
                datasets: [{ label: 'View Count', data: [0], backgroundColor: '#e0e0e0' }]
            };
        }
        const sorted = videosWithStats
            .map(v => ({ name: v, count: contentStats[v]?.times_visited || 0 }))
            .sort((a, b) => b.count - a.count);
        return {
            labels: sorted.map(v => v.name),
            datasets: [{
                label: 'View Count',
                data: sorted.map(v => v.count),
                backgroundColor: '#36A2EB',
                borderColor: '#2086c2',
                borderWidth: 1
            }]
        };
    };

    const pieChartOptions = {
        maintainAspectRatio: false,
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
            },
            tooltip: {
                callbacks: {
                    label: function(context) {
                        let label = context.label || '';
                        if (label) {
                            label += ': ';
                        }
                        if (context.parsed !== null) {
                            label += context.parsed;
                        }
                        return label;
                    }
                }
            }
        }
    };

    const barChartOptions = {
        maintainAspectRatio: false,
        responsive: true,
        indexAxis: 'y',
        scales: {
            x: { beginAtZero: true, ticks: { precision: 0 } },
            y: { grid: { display: false } }
        },
        plugins: {
            legend: {
                display: true,
                position: 'top',
            },
        }
    };


    if (loading) {
        return (
            <Box className="cp-loading-box">
                <CircularProgress />
                <Typography className="cp-loading-text">Loading content performance data...</Typography>
            </Box>
        );
    }

    if (error) {
        return <Container className="content-performance cp-container cp-error-container"><Alert severity="error">{error}</Alert></Container>;
    }

    const mostViewed = getMostViewedContent();

    return (
        <Container maxWidth="lg" className="content-performance cp-container">
            <Typography variant="h4" component="h1" gutterBottom className="cp-main-title">
                Content Performance Dashboard
            </Typography>

            {/* MODIFIED GRID FOR TOP STATS - Items are now xs={12} to stack vertically */}
            <Grid container spacing={3} className="cp-top-stats-grid">
                <Grid item xs={12}> {/* Full width */}
                    <Paper elevation={3} className="cp-paper cp-top-viewed-paper">
                        <Typography variant="h6" gutterBottom className="cp-paper-title">Top 5 Most Viewed</Typography>
                        {mostViewed.length > 0 ? (
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell className="cp-table-cell-bold">#</TableCell>
                                            <TableCell className="cp-table-cell-bold">Video Name</TableCell>
                                            <TableCell className="cp-table-cell-bold" align="right">View Count</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {mostViewed.map((video, index) => (
                                            <TableRow key={video.name}>
                                                <TableCell>{index + 1}</TableCell>
                                                <TableCell>{video.name}</TableCell>
                                                <TableCell align="right">{video.count}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        ) : (
                            <Typography className="cp-no-data-text-inline">No view data available.</Typography>
                        )}
                    </Paper>
                </Grid>

                <Grid item xs={12}> {/* Full width, will stack below previous item */}
                    <Paper elevation={3} className="cp-paper cp-views-overview-paper">
                        <Typography variant="h6" gutterBottom className="cp-paper-title">Content Views Overview</Typography>
                        <Box className="cp-chart-box">
                            <Bar data={getVideoViewsBarData()} options={barChartOptions} />
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            <Typography variant="h5" component="h2" gutterBottom className="cp-section-subtitle">
                Detailed Content Statistics
            </Typography>

            {videos.length === 0 ? (
                <Alert severity="info">No videos found in the database to display detailed stats.</Alert>
            ) : (
                videos.map((videoName) => {
                    const stats = contentStats[videoName] || {};
                    const suggestions = (stats.user_suggestions || [])
                        .filter(s => s && s.trim() && !['na', 'n/a', 'none'].includes(s.trim().toLowerCase()));
                    const relevanceData = getChartData(videoName, 'relevance_score');
                    const difficultyData = getChartData(videoName, 'difficulty_score');

                    return (
                        <Accordion
                            key={videoName}
                            expanded={expandedAccordion === videoName}
                            onChange={handleAccordionChange(videoName)}
                            className="cp-video-accordion"
                        >
                            <AccordionSummary
                                expandIcon={<ExpandMoreIcon />}
                                aria-controls={`${videoName}-content`}
                                id={`${videoName}-header`}
                                className="cp-video-accordion-summary"
                            >
                                <Typography className="cp-video-accordion-title">{videoName}</Typography>
                                <Typography className="cp-video-accordion-views">
                                    {stats.times_visited || 0} Views
                                </Typography>
                            </AccordionSummary>
                            <AccordionDetails className="cp-video-accordion-details">
                                <Grid container spacing={3}>
                                    <Grid item xs={12} md={6}>
                                        <Typography variant="subtitle1" gutterBottom className="cp-chart-title">Relevance Feedback</Typography>
                                        <Box className="cp-chart-box cp-pie-chart-box">
                                            {relevanceData ? (
                                                <Pie data={relevanceData} options={pieChartOptions} />
                                            ) : (
                                                <Typography className="cp-no-chart-data-text">No relevance data</Typography>
                                            )}
                                        </Box>
                                    </Grid>
                                    <Grid item xs={12} md={6}>
                                        <Typography variant="subtitle1" gutterBottom className="cp-chart-title">Difficulty Rating</Typography>
                                        <Box className="cp-chart-box cp-pie-chart-box">
                                            {difficultyData ? (
                                                <Pie data={difficultyData} options={pieChartOptions} />
                                            ) : (
                                                <Typography className="cp-no-chart-data-text">No difficulty data</Typography>
                                            )}
                                        </Box>
                                    </Grid>
                                </Grid>

                                <Paper elevation={0} variant="outlined" className="cp-suggestions-paper">
                                    <Typography variant="h6" component="div" className="cp-suggestions-section-title">
                                        User Suggestions
                                    </Typography>
                                    <Box className="cp-suggestions-content-box">
                                        {suggestions.length > 0 ? (
                                            <List dense disablePadding className="cp-suggestions-list">
                                                {suggestions.map((s, i) => (
                                                    <ListItem key={i} disableGutters className="cp-suggestion-item">
                                                        <ListItemText primary={s} />
                                                    </ListItem>
                                                ))}
                                            </List>
                                        ) : (
                                            <Typography className="cp-no-suggestions-text">
                                                No specific suggestions provided for this content.
                                            </Typography>
                                        )}
                                    </Box>
                                </Paper>
                            </AccordionDetails>
                        </Accordion>
                    );
                })
            )}
        </Container>
    );
};

export default ContentPerformance;