"""
Date utility functions for time-based filtering
"""
from datetime import datetime, timedelta
from typing import Tuple, Optional


def get_date_range_for_filter(time_filter: str) -> Tuple[Optional[datetime], Optional[datetime]]:
    """
    Convert time filter string to date range.
    
    Args:
        time_filter: One of "today", "week", "month", "year", "anytime"
        
    Returns:
        Tuple of (start_date, end_date) where end_date is typically None (current time)
    """
    now = datetime.utcnow()
    
    if time_filter == "anytime" or not time_filter:
        return None, None
    elif time_filter == "today":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        return start, None
    elif time_filter == "week":
        start = now - timedelta(days=7)
        return start, None
    elif time_filter == "month":
        start = now - timedelta(days=30)
        return start, None
    elif time_filter == "year":
        start = now - timedelta(days=365)
        return start, None
    else:
        return None, None

