<?php

declare(strict_types=1);

namespace App\Command;

use App\Feed\Enum\FeedErrorType;
use App\Feed\Repository\FeedRepository;
use App\Feed\Service\FeedErrorService;
use App\Feed\Service\FeedService;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Throwable;

#[AsCommand(name: 'feed:update', description: 'Fetch new items for all configured feeds.')]
final class UpdateFeedsCommand extends Command
{
    private const float SLOW_FEED_SECONDS = 2.0;

    public function __construct(
        private readonly ManagerRegistry $registry,
        private readonly FeedRepository $feedRepository,
        private readonly FeedService $feedService,
        private readonly FeedErrorService $errorService,
    ) {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $startedAt = microtime(true);
        $total = 0;
        $failed = 0;

        foreach ($this->feedRepository->findIdsOldestUpdatedFirst() as $feedId) {
            $feed = $this->feedRepository->find($feedId);
            if ($feed === null) {
                continue;
            }

            $feedStartedAt = microtime(true);
            try {
                $newItems = $this->feedService->parseFeed($feed);
                $total += $newItems;
                $feedDuration = microtime(true) - $feedStartedAt;

                if (
                    $newItems > 0
                    || $output->isVerbose()
                    || $feedDuration >= self::SLOW_FEED_SECONDS
                ) {
                    $output->writeln(sprintf(
                        '%s: %d new item(s) in %.2fs',
                        $feed->getName(),
                        $newItems,
                        $feedDuration,
                    ));
                }
            } catch (Throwable $throwable) {
                ++$failed;
                $output->writeln(sprintf(
                    '<error>%s failed after %.2fs: %s</error>',
                    $feed->getName(),
                    microtime(true) - $feedStartedAt,
                    $throwable->getMessage(),
                ));

                $this->registry->resetManager();
                try {
                    $this->errorService->report(
                        FeedErrorType::ERROR,
                        $throwable->getMessage(),
                        null,
                        $this->feedRepository->find($feedId),
                    );
                } catch (Throwable $reportError) {
                    $output->writeln('Could not record feed error: ' . $reportError->getMessage(), OutputInterface::OUTPUT_RAW);
                    $this->registry->resetManager();
                }
            }
        }

        $output->writeln(sprintf(
            '<info>Finished: %d new item(s), %d failed feed(s) in %.2fs.</info>',
            $total,
            $failed,
            microtime(true) - $startedAt,
        ));

        return $failed === 0 ? self::SUCCESS : self::FAILURE;
    }
}
