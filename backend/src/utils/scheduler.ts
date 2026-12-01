import cron from 'node-cron';
import { SubscriptionService } from '../modules/subscription/subscription.service';
import { prisma } from './prisma';

// Planifie les tâches récurrentes (relances d'abonnement).
export function startSchedulers(): void {
  const subscriptionService = new SubscriptionService();

  // Tous les jours à 08:00 (heure du serveur) : relances J-3 et J-1
  cron.schedule('0 8 * * *', async () => {
    try {
      const result = await subscriptionService.runExpiryReminders();
      if (result.sent > 0) {
        console.log(`📧 Relances d'abonnement envoyées : ${result.sent}`);
      }
    } catch (e) {
      console.error('Scheduler runExpiryReminders error:', e);
    }
  });

  // Toutes les 6 heures : petite requête pour garder la base active
  // (Supabase gratuit met le projet en pause après 7 jours sans activité).
  const keepAlive = async () => {
    try {
      await prisma.organization.count();
    } catch (e) {
      console.error('Scheduler keep-alive DB error:', e);
    }
  };
  cron.schedule('0 */6 * * *', keepAlive);
  void keepAlive();

  console.log('⏰ Planificateur démarré (relances quotidiennes 08:00, keep-alive DB toutes les 6 h)');
}
