/**
 * Activity Tracker
 * Tracks chatbot actions and displays them in the dashboard
 */

class ActivityTracker {
  constructor() {
    // In-memory activity storage (max 100 activities)
    this.activities = [];
    this.maxActivities = 100;
  }

  /**
   * Add a new activity
   * @param {string} type - Activity type (chat, create_quotation, create_invoice, etc.)
   * @param {string} description - Activity description
   * @param {Object} details - Additional details
   * @param {string} status - Status (success, error, pending)
   */
  addActivity(type, description, details = {}, status = 'success') {
    const activity = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      type,
      description,
      details,
      status
    };

    this.activities.unshift(activity);

    // Keep only the most recent activities
    if (this.activities.length > this.maxActivities) {
      this.activities = this.activities.slice(0, this.maxActivities);
    }

    console.log(`[Activity] ${type}: ${description} (${status})`);

    return activity;
  }

  /**
   * Get recent activities
   * @param {number} limit - Number of activities to return
   */
  getRecentActivities(limit = 20) {
    return this.activities.slice(0, limit);
  }

  /**
   * Get activities by type
   * @param {string} type - Activity type
   */
  getActivitiesByType(type) {
    return this.activities.filter(a => a.type === type);
  }

  /**
   * Clear all activities
   */
  clearActivities() {
    this.activities = [];
  }

  /**
   * Format activity for display
   */
  formatActivity(activity) {
    const time = new Date(activity.timestamp).toLocaleString();
    const statusIcon = activity.status === 'success' ? '✅' : activity.status === 'error' ? '❌' : '⏳';
    const typeIcon = this.getTypeIcon(activity.type);

    return {
      ...activity,
      time,
      statusIcon,
      typeIcon
    };
  }

  /**
   * Get icon for activity type
   */
  getTypeIcon(type) {
    const icons = {
      'chat': '💬',
      'create_quotation': '📄',
      'create_invoice': '🧾',
      'create_purchase_order': '🛒',
      'create_delivery_order': '🚚',
      'view_data': '📊',
      'error': '⚠️'
    };

    return icons[type] || '📌';
  }

  /**
   * Get activity statistics
   */
  getStatistics() {
    const stats = {
      total: this.activities.length,
      byType: {},
      byStatus: {
        success: 0,
        error: 0,
        pending: 0
      }
    };

    this.activities.forEach(activity => {
      stats.byType[activity.type] = (stats.byType[activity.type] || 0) + 1;
      stats.byStatus[activity.status]++;
    });

    return stats;
  }
}

// Export singleton instance
export default new ActivityTracker();
