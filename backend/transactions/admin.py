from django.contrib import admin

from .models import NumberSequence, TrxnLine, TrxnMast


class TrxnLineInline(admin.TabularInline):
    model = TrxnLine
    extra = 0


@admin.register(TrxnMast)
class TrxnMastAdmin(admin.ModelAdmin):
    list_display = ['doc_no', 'client', 'inv_date', 'net_amt']
    inlines = [TrxnLineInline]


admin.site.register(NumberSequence)
