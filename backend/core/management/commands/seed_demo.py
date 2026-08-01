from django.core.management.base import BaseCommand

from accounts.models import User
from core.models import CompanyProfile
from masters.models import ClientMaster, ItemMaster


class Command(BaseCommand):
    help = 'Seed demo login accounts and a sample client/item for local dev/testing.'

    def handle(self, *args, **options):
        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser(
                username='admin', email='admin@example.com', password='Admin@12345',
                role=User.Role.ADMIN, first_name='System', last_name='Admin',
            )
            self.stdout.write(self.style.SUCCESS('Created admin / Admin@12345'))

        if not User.objects.filter(username='biller').exists():
            User.objects.create_user(
                username='biller', email='biller@example.com', password='Biller@12345',
                role=User.Role.USER, first_name='Sample', last_name='Biller',
            )
            self.stdout.write(self.style.SUCCESS('Created biller / Biller@12345'))

        client, created = ClientMaster.objects.get_or_create(
            client_code='CL0001',
            defaults=dict(
                client_name='Acme Traders', address1='12 MG Road', city='Pune',
                state='Maharashtra', country='IN', pincode='411001',
                contact_no='9999999999', email='accounts@acme.example',
                pan='ABCDE1234F', gst='27ABCDE1234F1Z5',
            ),
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f'Created client {client.client_code}'))

        item, created = ItemMaster.objects.get_or_create(
            item_code='IT0001',
            defaults=dict(
                item_name='Consulting Services', item_type='SRV', default_rate=1500,
                hsn_code='998311', gst_rate=18,
            ),
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f'Created item {item.item_code}'))

        # Second sample client/item shaped like the print-layout reference
        # invoice, but with placeholder (not real third-party) details.
        sample_client, created = ClientMaster.objects.get_or_create(
            client_code='CL0002',
            defaults=dict(
                client_name='Sample Broking Pvt Ltd', state='Maharashtra', country='IN',
                gst='27AAAAA0000A1Z5',
            ),
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f'Created client {sample_client.client_code}'))

        smc, created = ItemMaster.objects.get_or_create(
            item_code='SMC',
            defaults=dict(
                item_name='Software Maintenance Contract', item_type='SRV', default_rate=6000,
                gst_rate=18,
            ),
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f'Created item {smc.item_code}'))

        # Placeholder company profile -- set your real business/bank details
        # via Django admin (/admin/) or PATCH /api/company-profile/ instead
        # of hard-coding them here, since this file is committed to source
        # control.
        profile = CompanyProfile.load()
        if profile.name == 'Your Company Name':
            profile.name = 'Demo Software Pvt Ltd'
            profile.short_code = 'DEMO'
            profile.address = '123 Business Park Road, Sample City, MH 400001'
            profile.mobile = '+91-9000000000'
            profile.email = 'billing@example.com'
            profile.gstin = '27AAAAA0000A1Z5'
            profile.bank_account_no = 'A/C:000000000000'
            profile.bank_name = 'Sample Bank'
            profile.bank_ifsc = 'SMPL0000001'
            profile.cheque_favour_name = 'Demo Software Pvt Ltd'
            profile.terms = 'Subject to local jurisdiction.'
            profile.reverse_charge_applicable = False
            profile.footer_tagline = 'SIMPLE SOLUTIONS FOR A COMPLEX WORLD'
            profile.save()
            self.stdout.write(self.style.SUCCESS('Seeded CompanyProfile (placeholder demo data)'))
