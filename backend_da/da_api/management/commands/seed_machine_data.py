import csv
from pathlib import Path
from django.core.management.base import BaseCommand
from da_api.models import EnglishMachineData, ChineseMachineData


class Command(BaseCommand):
    help = "Seed machine data for English and Chinese datasets"

    def add_arguments(self, parser):
        # Optional argument to specify the dataset to seed
        parser.add_argument(
            '--lang',
            type=str,
            choices=['en', 'ch'],
            help="Specify the dataset to seed: 'en' for English or 'ch' for Chinese.",
        )

    def handle(self, *args, **kwargs):
        base_path = Path(__file__).resolve().parent.parent.parent.parent / "csv"

        # Define file paths and their respective models
        datasets = {
            "en": {"model": EnglishMachineData, "file": base_path / "machine_data_eng.csv"},
            "ch": {"model": ChineseMachineData, "file": base_path / "machine_data_chn.csv"},
        }

        # Get the specified language
        language = kwargs.get('lang')  # Updated to match the argument name

        if language:
            # Seed the specified dataset
            dataset = datasets.get(language)
            if dataset:
                self.seed_model(dataset["model"], dataset["file"])
            else:
                self.stderr.write(self.style.ERROR("Invalid language specified."))
        else:
            # Seed all datasets if no language is specified
            for key, dataset in datasets.items():
                self.seed_model(dataset["model"], dataset["file"])

    def seed_model(self, model, file_path):
        if not file_path.exists():
            self.stderr.write(self.style.ERROR(f"File not found: {file_path}"))
            return

        try:
            with open(file_path, mode="r", encoding="utf-8") as file:
                # Specify fieldnames explicitly for better error handling
                reader = csv.DictReader(file, fieldnames=[
                    "index", "model_name", "temperature", "prompt_name", "prompt_task",
                    "noun_0", "noun_1", "noun_2", "noun_3", "noun_4", "noun_5",
                    "noun_6", "noun_7", "noun_8", "noun_9", "dat"
                ])
                next(reader, None)  # Skip the header row if it's present

                count = 0
                total_seeded = 0

                for row in reader:
                    # Check if the record already exists
                    exists = model.objects.filter(
                        model_name=row["model_name"],
                        temperature=float(row["temperature"]),
                        prompt_name=row["prompt_name"],
                        prompt_task=row["prompt_task"],
                        dat=float(row["dat"]),
                    ).exists()

                    if not exists:
                        # Create the record
                        model.objects.create(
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
                            dat=float(row["dat"]),
                            index=row["index"],
                        )
                        count += 1
                        total_seeded += 1

                        # Print status update every 100 rows
                        if count % 100 == 0:
                            self.stdout.write(self.style.NOTICE(f"Seeded {count} rows for {model.__name__}..."))

                self.stdout.write(self.style.SUCCESS(f"Finished seeding {total_seeded} new records for {model.__name__}"))
        except Exception as e:
            self.stderr.write(self.style.ERROR(f"Error seeding data for {model.__name__}: {e}"))
