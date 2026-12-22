import logging

from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Employee

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Employee)
def employee_created(sender, instance, created, raw, **kwargs):
    if created and not raw:
        logger.info("Создан сотрудник id=%s", instance.pk)


@receiver(post_delete, sender=Employee)
def employee_deleted(sender, instance, **kwargs):
    logger.info("Удалён сотрудник id=%s", instance.pk)
