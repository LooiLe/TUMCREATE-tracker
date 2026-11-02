import nodemailer from 'nodemailer';

export interface SendOtpResult {
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Checks if production SMTP credentials are configured in environment variables.
 */
export function isSmtpConfigured(): boolean {
  return !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );
}

/**
 * Creates and returns a Nodemailer transporter instance.
 */
function getTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const user = process.env.SMTP_USER;
  // Google app passwords frequently contain spaces (e.g. "usvg yzzz afbs uopg"); strip whitespace
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.replace(/\s+/g, '') : '';

  // If host is Gmail or user is @gmail.com, use Nodemailer's built-in 'gmail' service
  // This automatically resolves ports (587/465) and prevents ETIMEDOUT greeting errors
  if (host.includes('gmail') || (user && user.includes('@gmail.com'))) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass,
      },
    });
  }

  // Fallback to custom SMTP host/port for institutional mail servers
  const secure = port === 465;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
  });
}

/**
 * Generates an accessible, branded HTML email template for TUMCREATE Progress OTP.
 */
function buildOtpEmailHtml(email: string, code: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TUMCREATE Progress Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="min-width: 100%; background-color: #f4f6f9; padding: 40px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05); overflow: hidden;">
          
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #0f172a; padding: 28px 32px; text-align: left; border-bottom: 3px solid #2563eb;">
              <div style="font-size: 13px; font-weight: 700; color: #60a5fa; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 4px;">
                TUMCREATE Progress
              </div>
              <h1 style="margin: 0; font-size: 20px; font-weight: 700; color: #ffffff; line-height: 1.3;">
                Institutional Verification Code
              </h1>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 32px 32px 24px 32px; text-align: left;">
              <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: #334155;">
                Hello,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                You recently requested access to the <strong>TUMCREATE Progress</strong> research workspace for <strong style="color: #0f172a;">${email}</strong>. Use the 6-digit one-time verification code below to complete your authentication:
              </p>

              <!-- OTP Code Display Card -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
                <tr>
                  <td align="center" style="background-color: #f8fafc; border: 2px dashed #93c5fd; border-radius: 12px; padding: 20px;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em; color: #2563eb; margin-bottom: 6px;">
                      Your One-Time Code
                    </div>
                    <div style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 0.25em; color: #1e3a8a; padding: 4px 0;">
                      ${code}
                    </div>
                    <div style="font-size: 12px; color: #64748b; margin-top: 6px;">
                      ⏱ Expires in <strong>10 minutes</strong>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
                <tr>
                  <td style="font-size: 12px; color: #1e40af; line-height: 1.5;">
                    <strong>Security Reminder:</strong> Never share this code with anyone. TUMCREATE staff or administrators will never ask for your verification code.
                  </td>
                </tr>
              </table>

              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                If you did not request this verification code, please disregard this email. Your account remains secure.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #f1f5f9; text-align: center;">
              <p style="margin: 0 0 4px 0; font-size: 11px; color: #64748b; font-weight: 600;">
                TUMCREATE Progress Platform
              </p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">
                CREATE Tower, 1 Create Way, Singapore 138602
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Dispatches a 6-digit OTP code to the requested email.
 * If SMTP credentials are missing, falls back to simulated development mode.
 */
export async function sendOtpEmail(email: string, code: string): Promise<SendOtpResult> {
  const cleanEmail = email.trim().toLowerCase();

  // If SMTP is not yet configured, log to console and return simulated
  if (!isSmtpConfigured()) {
    console.warn('====================================================');
    console.warn('[TUMCREATE Progress AUTH] SMTP Not Configured in .env!');
    console.warn(`[TUMCREATE Progress AUTH] Target Email: ${cleanEmail}`);
    console.warn(`[TUMCREATE Progress AUTH] One-Time Password (OTP): >>> ${code} <<<`);
    console.warn('To enable real email dispatch, configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in .env');
    console.warn('====================================================');

    return {
      success: true,
      simulated: true,
    };
  }

  try {
    const transporter = getTransporter();
    const fromAddress = process.env.EMAIL_FROM || `TUMCREATE Progress <${process.env.SMTP_USER}>`;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: cleanEmail,
      subject: `Your TUMCREATE Progress Verification Code: ${code}`,
      text: `Your TUMCREATE Progress verification code is: ${code}\n\nThis code will expire in 10 minutes.\n\nIf you did not request this, please ignore this email.`,
      html: buildOtpEmailHtml(cleanEmail, code),
    });

    console.log(`[TUMCREATE Progress AUTH] OTP successfully sent to ${cleanEmail} (Message ID: ${info.messageId})`);

    return {
      success: true,
      simulated: false,
      messageId: info.messageId,
    };
  } catch (err: any) {
    console.error(`[TUMCREATE Progress AUTH] Failed to send OTP email to ${cleanEmail}:`, err);
    return {
      success: false,
      error: err.message || 'Failed to dispatch email via SMTP server.',
    };
  }
}

export interface ActionDiffItem {
  field: string;
  oldValue: string;
  newValue: string;
}

export interface SendActionAlertParams {
  type: 'created' | 'updated';
  recipientEmail: string;
  recipientName: string;
  actorName: string;
  action: {
    id: string;
    title: string;
    notes?: string | null;
    priority: string;
    status: string;
    dueDate?: string | null;
    workingAreaName?: string | null;
    category?: string | null;
  };
  diffs?: ActionDiffItem[];
}

export interface SendActionAlertResult {
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Maps status keys to human-friendly display labels
 */
export function formatStatusLabel(status?: string | null): string {
  if (!status) return 'None';
  switch (status.toLowerCase()) {
    case 'todo':
      return 'To Do';
    case 'in_progress':
      return 'In Progress';
    case 'blocked':
      return 'Blocked';
    case 'completed':
      return 'Completed';
    case 'expired':
      return 'Expired';
    default:
      return status;
  }
}

/**
 * Maps priority keys to human-friendly display labels
 */
export function formatPriorityLabel(priority?: string | null): string {
  if (!priority) return 'None';
  switch (priority.toLowerCase()) {
    case 'urgent':
      return 'Urgent';
    case 'high':
      return 'High';
    case 'medium':
      return 'Medium';
    case 'low':
      return 'Low';
    default:
      return priority;
  }
}

function getPriorityColor(priority?: string | null): { bg: string; text: string; border: string } {
  switch (priority?.toLowerCase()) {
    case 'urgent':
      return { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' };
    case 'high':
      return { bg: '#ffedd5', text: '#9a3412', border: '#fdba74' };
    case 'medium':
      return { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' };
    case 'low':
    default:
      return { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' };
  }
}

function getStatusColor(status?: string | null): { bg: string; text: string; border: string } {
  switch (status?.toLowerCase()) {
    case 'completed':
      return { bg: '#dcfce7', text: '#166534', border: '#86efac' };
    case 'in_progress':
      return { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' };
    case 'blocked':
      return { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' };
    case 'expired':
      return { bg: '#fef2f2', text: '#b91c1c', border: '#fca5a5' };
    case 'todo':
    default:
      return { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' };
  }
}

function getFieldIcon(field: string): string {
  const f = field.toLowerCase();
  if (f.includes('priority')) return '⚡';
  if (f.includes('status')) return '📌';
  if (f.includes('due') || f.includes('date')) return '📅';
  if (f.includes('area')) return '🏢';
  if (f.includes('assignee') || f.includes('owner')) return '👤';
  if (f.includes('title')) return '🏷️';
  if (f.includes('note') || f.includes('desc')) return '📝';
  if (f.includes('category')) return '🔬';
  return '•';
}

function renderFieldValueBadge(field: string, val: string, isOld: boolean = false): string {
  if (!val || val === 'None' || val === 'Empty' || val === 'No due date') {
    return `<span style="color: #94a3b8; font-style: italic; font-size: 12px;">None</span>`;
  }

  const normalized = field.toLowerCase();

  // Priority formatting with semantic badge
  if (normalized.includes('priority')) {
    const col = getPriorityColor(val);
    if (isOld) {
      return `<span style="display: inline-block; background-color: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 4px; font-size: 12px; text-decoration: line-through;">${val}</span>`;
    }
    return `<span style="display: inline-block; background-color: ${col.bg}; color: ${col.text}; border: 1px solid ${col.border}; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${val}</span>`;
  }

  // Status formatting with semantic badge
  if (normalized.includes('status')) {
    const col = getStatusColor(val);
    if (isOld) {
      return `<span style="display: inline-block; background-color: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 4px; font-size: 12px; text-decoration: line-through;">${val}</span>`;
    }
    return `<span style="display: inline-block; background-color: ${col.bg}; color: ${col.text}; border: 1px solid ${col.border}; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${val}</span>`;
  }

  // Due Date
  if (normalized.includes('due date')) {
    if (isOld) {
      return `<span style="color: #64748b; text-decoration: line-through; font-size: 12px;">${val}</span>`;
    }
    return `<span style="display: inline-block; background-color: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${val}</span>`;
  }

  // Assignee
  if (normalized.includes('assignee')) {
    if (isOld) {
      return `<span style="color: #64748b; text-decoration: line-through; font-size: 12px;">${val}</span>`;
    }
    return `<span style="display: inline-block; background-color: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${val}</span>`;
  }

  // Generic fallback
  if (isOld) {
    return `<span style="color: #64748b; text-decoration: line-through; font-size: 12px;">${val}</span>`;
  }
  return `<span style="display: inline-block; background-color: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;">${val}</span>`;
}

/**
 * Safely escapes HTML and converts newlines into <br /> tags
 * so multiline text and blank lines are faithfully preserved across all email clients.
 */
export function formatNotesHtml(text?: string | null): string {
  if (!text) return '';
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  // Convert newlines into HTML break tags; consecutive newlines yield visible blank lines
  return escaped.replace(/\r\n|\r|\n/g, '<br />');
}

/**
 * Generates Jira-style HTML email for Action Assignment or Update notifications.
 */
function buildActionAlertEmailHtml(params: SendActionAlertParams): string {
  const { type, recipientName, actorName, action, diffs = [] } = params;
  const isCreated = type === 'created';

  const statusLabel = formatStatusLabel(action.status);
  const priorityLabel = formatPriorityLabel(action.priority);
  const statusColor = getStatusColor(action.status);
  const priorityColor = getPriorityColor(action.priority);

  const headline = isCreated ? 'New Action Assigned' : 'Action Updated';
  const bannerAccent = isCreated ? '#2563eb' : '#0284c7';
  const categoryLabel = action.category === 'non_research' ? 'Administrative / General' : 'Research & Engineering';

  // Render Jira-style Diff Items
  let diffsHtml = '';
  if (!isCreated && diffs.length > 0) {
    const items = diffs
      .map((d) => {
        const isNotesField = d.field.toLowerCase().includes('note') || d.field.toLowerCase().includes('desc');
        if (isNotesField) {
          return `
          <div style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
            <div style="font-weight: 600; color: #334155; margin-bottom: 6px;">${d.field}:</div>
            ${
              d.oldValue && d.oldValue !== 'None'
                ? `
              <div style="margin-bottom: 6px;">
                <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">Previous:</span>
                <div style="color: #64748b; text-decoration: line-through; font-size: 12px; padding: 6px 10px; background-color: #f1f5f9; border-radius: 4px; margin-top: 2px; word-break: break-word;">
                  ${formatNotesHtml(d.oldValue)}
                </div>
              </div>`
                : ''
            }
            <div>
              <span style="font-size: 11px; font-weight: 700; color: #047857; text-transform: uppercase;">Updated To:</span>
              <div style="color: #0f172a; font-size: 12px; padding: 6px 10px; background-color: #f0fdf4; border-radius: 4px; margin-top: 2px; word-break: break-word;">
                ${formatNotesHtml(d.newValue)}
              </div>
            </div>
          </div>
          `;
        }
        return `
        <div style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
          <span style="font-weight: 600; color: #334155; display: inline-block; min-width: 120px;">${d.field}:</span>
          <span style="display: inline-block;">
            ${renderFieldValueBadge(d.field, d.oldValue, true)}
            <span style="color: #64748b; font-size: 13px; margin: 0 6px;">&rarr;</span>
            ${renderFieldValueBadge(d.field, d.newValue, false)}
          </span>
        </div>
        `;
      })
      .join('');

    diffsHtml = `
    <div style="margin: 18px 0; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #f8fafc; padding: 8px 14px; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; border-bottom: 1px solid #e2e8f0;">
        Changes Made
      </div>
      ${items}
    </div>
    `;
  }

  return `
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #f4f6f8; margin: 0; padding: 24px 12px;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; border: 1px solid #e2e8f0; overflow: hidden;">
    
    <!-- Top Header Banner -->
    <div style="background-color: #0b1329; padding: 20px 24px; border-bottom: 3px solid ${bannerAccent};">
      <div style="font-size: 11px; font-weight: 700; color: #38bdf8; text-transform: uppercase; margin-bottom: 4px;">
        TUMCREATE Progress
      </div>
      <div style="font-size: 18px; font-weight: 700; color: #ffffff; line-height: 1.3;">
        ${headline}
      </div>
    </div>

    <!-- Main Content -->
    <div style="padding: 24px;">
      <p style="margin: 0 0 6px 0; font-size: 15px; color: #1e293b;">
        Hello <strong>${recipientName}</strong>,
      </p>
      <p style="margin: 0 0 18px 0; font-size: 14px; color: #475569; line-height: 1.5;">
        <strong>${actorName}</strong> ${isCreated ? 'assigned a new action item to you:' : 'updated an action item assigned to you:'}
      </p>

      <!-- Action Hero Card -->
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; border-radius: 6px; padding: 14px 16px; margin-bottom: 18px;">
        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
          ${categoryLabel}
        </div>
        <div style="font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.4; margin-bottom: 12px;">
          ${action.title}
        </div>
        <div style="font-size: 13px; color: #475569; line-height: 1.8;">
          <div><strong style="min-width: 100px; display: inline-block;">Status:</strong> <span style="display: inline-block; background-color: ${statusColor.bg}; color: ${statusColor.text}; border: 1px solid ${statusColor.border}; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${statusLabel}</span></div>
          <div><strong style="min-width: 100px; display: inline-block;">Priority:</strong> <span style="display: inline-block; background-color: ${priorityColor.bg}; color: ${priorityColor.text}; border: 1px solid ${priorityColor.border}; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${priorityLabel}</span></div>
          ${action.dueDate ? `<div><strong style="min-width: 100px; display: inline-block;">Due Date:</strong> ${action.dueDate}</div>` : ''}
          ${action.workingAreaName ? `<div><strong style="min-width: 100px; display: inline-block;">Working Area:</strong> ${action.workingAreaName}</div>` : ''}
        </div>
      </div>

      ${diffsHtml}

      ${
        action.notes
          ? `
      <!-- Notes Card -->
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 3px solid #2563eb; border-radius: 6px; padding: 12px 16px; margin-bottom: 18px;">
        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #475569; margin-bottom: 6px;">
          Instructions & Notes:
        </div>
        <div style="font-size: 13px; line-height: 1.6; color: #334155; word-break: break-word;">
          ${formatNotesHtml(action.notes)}
        </div>
      </div>
      `
          : ''
      }

      <p style="margin: 18px 0 0 0; font-size: 12px; line-height: 1.5; color: #64748b; text-align: center;">
        You received this alert because an administrator assigned or modified this action item.
      </p>
    </div>

    <!-- Footer -->
    <div style="background-color: #f8fafc; padding: 16px 24px; border-top: 1px solid #e2e8f0; text-align: center;">
      <p style="margin: 0 0 4px 0; font-size: 12px; color: #64748b; font-weight: 600;">
        TUMCREATE Progress Platform
      </p>
      <p style="margin: 0; font-size: 11px; color: #94a3b8;">
        CREATE Tower, 1 Create Way, Singapore 138602
      </p>
    </div>

  </div>
</body>
</html>
  `;
}

/**
 * Dispatches an action alert email (creation or update with diffs) to the assignee.
 * If SMTP credentials are missing, falls back to simulated development logging.
 */
export async function sendActionAlertEmail(params: SendActionAlertParams): Promise<SendActionAlertResult> {
  const cleanEmail = params.recipientEmail.trim().toLowerCase();
  const subjectPrefix = params.type === 'created' ? '[TUMCREATE Action Assigned]' : '[TUMCREATE Action Updated]';
  const subject = `${subjectPrefix} ${params.action.title}`;

  // Build plaintext changelog for fallback / preview
  let textContent = `Hello ${params.recipientName},\n\n`;
  if (params.type === 'created') {
    textContent += `${params.actorName} assigned a new action to you:\n\n`;
  } else {
    textContent += `${params.actorName} updated an action assigned to you:\n\n`;
    if (params.diffs && params.diffs.length > 0) {
      textContent += `Changes Made:\n`;
      params.diffs.forEach((d) => {
        textContent += `- ${d.field}: ${d.oldValue || 'None'} -> ${d.newValue || 'None'}\n`;
      });
      textContent += `\n`;
    }
  }
  textContent += `Title: ${params.action.title}\n`;
  textContent += `Status: ${formatStatusLabel(params.action.status)}\n`;
  textContent += `Priority: ${formatPriorityLabel(params.action.priority)}\n`;
  if (params.action.dueDate) textContent += `Due Date: ${params.action.dueDate}\n`;
  if (params.action.workingAreaName) textContent += `Working Area: ${params.action.workingAreaName}\n`;
  if (params.action.notes) textContent += `\nNotes / Instructions:\n${params.action.notes}\n`;


  // Fallback if SMTP not configured
  if (!isSmtpConfigured()) {
    console.warn('====================================================');
    console.warn('[TUMCREATE Progress ACTION ALERT] SMTP Not Configured in .env!');
    console.warn(`[TUMCREATE Progress ACTION ALERT] Target: ${cleanEmail} (${params.recipientName})`);
    console.warn(`[TUMCREATE Progress ACTION ALERT] Subject: ${subject}`);
    console.warn(`[TUMCREATE Progress ACTION ALERT] Content:\n${textContent}`);
    console.warn('====================================================');

    return {
      success: true,
      simulated: true,
    };
  }

  try {
    const transporter = getTransporter();
    const fromAddress = process.env.EMAIL_FROM || `TUMCREATE Progress <${process.env.SMTP_USER}>`;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: cleanEmail,
      subject,
      text: textContent,
      html: buildActionAlertEmailHtml(params),
    });

    console.log(`[TUMCREATE Progress ACTION ALERT] Email successfully sent to ${cleanEmail} (Message ID: ${info.messageId})`);

    return {
      success: true,
      simulated: false,
      messageId: info.messageId,
    };
  } catch (err: any) {
    console.error(`[TUMCREATE Progress ACTION ALERT] Failed to send email to ${cleanEmail}:`, err);
    return {
      success: false,
      error: err.message || 'Failed to dispatch action alert email.',
    };
  }
}

