import csv
from pathlib import Path
from django.core.management.base import BaseCommand
from da_api.models import ChineseMachineData


class Command(BaseCommand):
    help = "Seed Chinese machine data"

    def add_arguments(self, parser):
        parser.add_argument('--limit', type=int, default=0, help='Maximum rows to load; 0 loads all rows.')

    def handle(self, *args, **kwargs):
        base_path = Path(__file__).resolve().parent.parent.parent.parent / "csv"
        file_path = base_path / "machine_data_chn.csv"

        if not file_path.exists():
            self.stderr.write(self.style.ERROR(f"File not found: {file_path}"))
            return

        try:
            with open(file_path, mode="r", encoding="utf-8") as file:
                # Do not erase local data until the replacement file is open.
                self.stdout.write(self.style.NOTICE("Deleting all existing records..."))
                deleted_count = ChineseMachineData.objects.all().delete()[0]
                self.stdout.write(self.style.SUCCESS(f"Deleted {deleted_count} existing records."))
                reader = csv.DictReader(
                    file,
                    fieldnames=[
                        "extra",
                        "noun_0",
                        "noun_1",
                        "noun_2",
                        "noun_3",
                        "noun_4",
                        "noun_5",
                        "noun_6",
                        "noun_7",
                        "noun_8",
                        "noun_9",
                        "index",
                        "model_name",
                        "temperature",
                        "prompt_name",
                        "prompt_task",
                        "dat",
                    ],
                )
                next(reader, None)  # Skip the header row
                total_seeded = 0
                total_processed = 0
                skipped_rows = 0

                self.stdout.write(self.style.SUCCESS(f"Start seeding data..."))
                for row in reader:
                    if kwargs['limit'] and total_processed >= kwargs['limit']:
                        break
                    total_processed += 1
                    try:
                        # Check if the row has the correct number of fields
                        if len(row) != 17:  # Adjust this number based on your field count
                            self.stderr.write(self.style.WARNING(f"Skipping row {total_processed}: Incorrect number of fields."))
                            skipped_rows += 1
                            continue

                        # Check if the record already exists
                        exists = ChineseMachineData.objects.filter(
                            model_name=row["model_name"],
                            temperature=float(row["temperature"]),
                            prompt_name=row["prompt_name"],
                            prompt_task=row["prompt_task"],
                            dat=float(row["dat"]),
                        ).exists()

                        if not exists:
                            # Create the record
                            ChineseMachineData.objects.create(
                                index=row["index"],  # Keep as string
                                model_name=row["model_name"],
                                temperature=float(row["temperature"]),
                                prompt_name=row["prompt_name"],
                                prompt_task=row["prompt_task"],
                                noun_0=row["noun_0"],
                                noun_1=row["noun_1"],
                                noun_2=row["noun_2"],
                                noun_3=row["noun_3"],
                                noun_4=row["noun_4"],
                                noun_5=row["noun_5"],
                                noun_6=row["noun_6"],
                                noun_7=row["noun_7"],
                                noun_8=row["noun_8"],
                                noun_9=row["noun_9"],
                                dat=float(row["dat"]),  # Convert to float
                            )
                            total_seeded += 1

                    except Exception as e:
                        skipped_rows += 1
                        self.stderr.write(self.style.ERROR(f"Skipping row {total_processed}: {e}"))
                        continue

                    # Print status update every 1000 rows
                    if total_processed % 1000 == 0:
                        self.stdout.write(self.style.NOTICE(
                            f"Processed {total_processed} rows so far... Seeded {total_seeded} new records."
                        ))

                self.stdout.write(self.style.SUCCESS(f"Finished processing {total_processed} rows."))
                self.stdout.write(self.style.SUCCESS(f"Seeded {total_seeded} new records."))
                self.stdout.write(self.style.WARNING(f"Skipped {skipped_rows} malformed rows."))
        except Exception as e:
            self.stderr.write(self.style.ERROR(f"Error seeding data: {e}"))
