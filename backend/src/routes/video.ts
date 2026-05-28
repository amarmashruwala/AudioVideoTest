import { Router, Response } from 'express';
import { authenticateToken, requireTenantUser, AuthenticatedRequest } from '../middleware/auth';
import { loadTenantServices } from '../middleware/tenant';
import { query } from '../db';

const router = Router();

// Apply auth and tenant loading middlewares
router.use(authenticateToken);
router.use(requireTenantUser);
router.use(loadTenantServices);

// ==========================================
// 1. Update Video Stream Metadata (Title/Summary)
// ==========================================
router.put('/settings', async (req: AuthenticatedRequest, res: Response) => {
  const { title, description } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Stream title is required.' });
  }

  try {
    const result = await req.videoService.updateMetadata(title, description);

    // Log action to audit logs
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [req.user!.tenant_id, req.user!.id, 'VIDEO_UPDATE_SETTINGS', JSON.stringify({ title, description })]
    );

    res.json({ success: true, message: 'Live stream settings updated successfully.', result });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update live stream settings.' });
  }
});

// ==========================================
// 2. Fetch Active RTMP Stream Key
// ==========================================
router.get('/stream-key', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const keyData = await req.videoService.getStreamKey();
    res.json(keyData);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve stream key.' });
  }
});

// ==========================================
// 3. Regenerate RTMP Stream Key
// ==========================================
router.post('/stream-key/regenerate', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await req.videoService.regenerateStreamKey();

    // Log action to audit logs (critical security action)
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action)
       VALUES ($1, $2, $3)`,
      [req.user!.tenant_id, req.user!.id, 'VIDEO_REGENERATE_STREAM_KEY']
    );

    res.json({ success: true, message: 'RTMP Stream Key rotated successfully.', result });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to rotate stream key.' });
  }
});

// ==========================================
// 4. Fetch Recent Chat Messages
// ==========================================
router.get('/chat', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const messages = await req.videoService.getChatMessages();
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve chat feed.' });
  }
});

// ==========================================
// 5. Delete Toxic Chat Message
// ==========================================
router.delete('/chat/:message_id', async (req: AuthenticatedRequest, res: Response) => {
  const { message_id } = req.params;

  try {
    const result = await req.videoService.deleteChatMessage(message_id);

    // Log action to audit logs
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [req.user!.tenant_id, req.user!.id, 'VIDEO_DELETE_CHAT_MSG', JSON.stringify({ message_id })]
    );

    res.json({ success: true, message: 'Message deleted successfully.', result });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete message.' });
  }
});

// ==========================================
// 6. Ban Offending User From Chat
// ==========================================
router.post('/chat/ban', async (req: AuthenticatedRequest, res: Response) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Username is required to perform a ban.' });
  }

  try {
    const result = await req.videoService.banUser(username);

    // Log action to audit logs
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [req.user!.tenant_id, req.user!.id, 'VIDEO_BAN_USER', JSON.stringify({ username })]
    );

    res.json({ success: true, message: `User ${username} has been permanently banned from chat.`, result });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to execute user ban.' });
  }
});

export default router;
