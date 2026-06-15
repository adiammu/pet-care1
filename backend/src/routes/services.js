import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Get all active services (any logged-in user)
router.get('/', requireAuth, async (req, res) => {
  try {
    const rows = await query('SELECT * FROM services WHERE active=1 ORDER BY name ASC');
    const servicesWithDetails = rows.map(service => ({
      ...service,
      price_display: `₹${(service.price_cents / 100).toFixed(2)}`,
      category: getServiceCategory(service.name),
      duration: getServiceDuration(service.name),
      features: getServiceFeatures(service.name)
    }));
    res.json(servicesWithDetails);
  } catch (error) {
    console.error('Services fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

// Get single service by ID
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const rows = await query('SELECT * FROM services WHERE id=? AND active=1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Service not found' });

    const service = rows[0];
    res.json({
      ...service,
      price_display: `₹${(service.price_cents / 100).toFixed(2)}`,
      category: getServiceCategory(service.name),
      duration: getServiceDuration(service.name),
      features: getServiceFeatures(service.name),
      includes: getServiceIncludes(service.name)
    });
  } catch (error) {
    console.error('Service fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch service' });
  }
});

// Create new service (Admin only)
router.post(
  '/',
  requireAuth,
  requireAdmin,
  [
    body('name').trim().isLength({ min: 2, max: 100 }),
    body('description').optional().trim().isLength({ max: 500 }),
    body('price_cents').isInt({ min: 100 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, price_cents, active = true } = req.body;
    try {
      const result = await query(
        'INSERT INTO services (name, description, price_cents, active) VALUES (?,?,?,?)',
        [name.trim(), description?.trim() || null, price_cents, active ? 1 : 0]
      );
      const service = await query('SELECT * FROM services WHERE id=?', [result.insertId]);
      res.status(201).json({ ...service[0], price_display: `₹${(service[0].price_cents/100).toFixed(2)}` });
    } catch (error) {
      console.error('Service creation error:', error);
      res.status(500).json({ error: 'Failed to create service' });
    }
  }
);

// Update service (Admin only)
router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('description').optional().trim().isLength({ max: 500 }),
    body('price_cents').optional().isInt({ min: 100 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { id } = req.params;
    const { name, description, price_cents, active } = req.body;

    try {
      const existing = await query('SELECT * FROM services WHERE id=?', [id]);
      if (!existing.length) return res.status(404).json({ error: 'Service not found' });

      await query(
        'UPDATE services SET name=COALESCE(?,name), description=COALESCE(?,description), price_cents=COALESCE(?,price_cents), active=COALESCE(?,active) WHERE id=?',
        [name?.trim() ?? null, description?.trim() ?? null, price_cents ?? null, typeof active === 'boolean' ? (active ? 1 : 0) : null, id]
      );

      const service = await query('SELECT * FROM services WHERE id=?', [id]);
      res.json({ ...service[0], price_display: `₹${(service[0].price_cents/100).toFixed(2)}` });
    } catch (error) {
      console.error('Service update error:', error);
      res.status(500).json({ error: 'Failed to update service' });
    }
  }
);

// Soft delete service (Admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await query('SELECT * FROM services WHERE id=?', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Service not found' });

    await query('UPDATE services SET active=0 WHERE id=?', [id]);
    res.json({ message: 'Service deleted successfully' });
  } catch (error) {
    console.error('Service deletion error:', error);
    res.status(500).json({ error: 'Failed to delete service' });
  }
});

// --- Helper Functions ---
function getServiceCategory(name) {
  const n = name.toLowerCase();
  if (n.includes('groom') || n.includes('bath')) return 'Grooming';
  if (n.includes('walk')) return 'Exercise';
  if (n.includes('medicine')) return 'Health';
  if (n.includes('feed')) return 'Nutrition';
  return 'General Care';
}
function getServiceDuration(name) {
  const n = name.toLowerCase();
  if (n.includes('groom') || n.includes('bath')) return '2-3 hours';
  if (n.includes('walk')) return '30-60 minutes';
  if (n.includes('medicine')) return '15-30 minutes';
  if (n.includes('feed')) return '15-20 minutes';
  return '1-2 hours';
}
function getServiceFeatures(name) {
  const n = name.toLowerCase();
  if (n.includes('groom')) return ['Professional grooming','Nail trimming','Ear cleaning','Teeth brushing','Flea treatment'];
  if (n.includes('walk')) return ['Daily walks','Exercise routines','Socialization','Basic training','Health monitoring'];
  if (n.includes('medicine')) return ['Teeth cleaning','Dental checkup','Oral health assessment','Preventive care','Treatment planning'];
  if (n.includes('feed')) return ['Premium food','Scheduled feeding','Portion control','Dietary monitoring','Clean water'];
  return ['Professional service','Quality care','Expert attention','Safe handling','Regular updates'];
}
function getServiceIncludes(name) {
  const n = name.toLowerCase();
  if (n.includes('groom')) return 'Shampoo, conditioner, blow dry, styling';
  if (n.includes('walk')) return 'Leash, treats, waste bags, water';
  if (n.includes('medicine')) return 'Professional cleaning, fluoride treatment, dental report';
  if (n.includes('feed')) return 'Premium products, feeding bowls, water';
  return 'All necessary supplies and equipment';
}

export default router;
